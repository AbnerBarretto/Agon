import React, { StrictMode, useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { agonHistory, useHistoryLayer } from './historyStack';

async function simulateBrowserBack() {
  await act(async () => {
    window.history.back();
    await new Promise((resolve) => setTimeout(resolve, 25));
  });
}

async function simulateBrowserForward() {
  await act(async () => {
    window.history.forward();
    await new Promise((resolve) => setTimeout(resolve, 25));
  });
}

async function flushMicrotasks() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });
}

describe('agonHistory & useHistoryLayer (History API stack)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/app');
    agonHistory.resetForTests();
    agonHistory.initialize();
  });

  it('initializes base history state with __agon metadata via replaceState', () => {
    expect(window.location.pathname).toBe('/app');
    expect(window.history.state).toEqual({
      __agon: true,
      route: 'app',
      tab: 'treino',
      layers: []
    });
  });

  it('pushes and restores tab & route navigation via pushState and popstate (Back & Forward)', async () => {
    const snapshots: Array<{ route: string; tab: string }> = [];
    const unsubscribe = agonHistory.subscribe((snap) => snapshots.push(snap));

    agonHistory.navigateTab('rotinas');
    expect(window.location.pathname).toBe('/app/rotinas');
    expect(agonHistory.getSnapshot()).toEqual({ route: 'app', tab: 'rotinas' });

    // Clicking the already active tab must not push duplicate history entries
    const pushSpy = vi.spyOn(window.history, 'pushState');
    agonHistory.navigateTab('rotinas');
    expect(pushSpy).not.toHaveBeenCalled();
    pushSpy.mockRestore();

    agonHistory.navigateTab('progresso');
    expect(window.location.pathname).toBe('/app/evolucao');

    await simulateBrowserBack();
    expect(window.location.pathname).toBe('/app/rotinas');
    expect(agonHistory.getSnapshot()).toEqual({ route: 'app', tab: 'rotinas' });

    await simulateBrowserBack();
    expect(window.location.pathname).toBe('/app');
    expect(agonHistory.getSnapshot()).toEqual({ route: 'app', tab: 'treino' });

    await simulateBrowserForward();
    expect(window.location.pathname).toBe('/app/rotinas');
    expect(agonHistory.getSnapshot()).toEqual({ route: 'app', tab: 'rotinas' });

    unsubscribe();
    expect(snapshots.length).toBeGreaterThanOrEqual(4);
  });

  it('handles nested LIFO overlay layers on Browser Back without StrictMode duplicates', async () => {
    function NestedOverlaysHarness() {
      const [editorOpen, setEditorOpen] = useState(false);
      const [catalogOpen, setCatalogOpen] = useState(false);
      const [muscleOpen, setMuscleOpen] = useState(false);

      useHistoryLayer(editorOpen, () => setEditorOpen(false), 'editor');
      useHistoryLayer(catalogOpen, () => setCatalogOpen(false), 'catalog');
      useHistoryLayer(muscleOpen, () => setMuscleOpen(false), 'muscle');

      return (
        <div>
          <button onClick={() => setEditorOpen(true)}>Open Editor</button>
          <button onClick={() => setCatalogOpen(true)}>Open Catalog</button>
          <button onClick={() => setMuscleOpen(true)}>Open Muscle</button>
          <button onClick={() => setMuscleOpen(false)}>Close Muscle UI</button>
          {editorOpen && <span>Editor Active</span>}
          {catalogOpen && <span>Catalog Active</span>}
          {muscleOpen && <span>Muscle Active</span>}
        </div>
      );
    }

    const pushSpy = vi.spyOn(window.history, 'pushState');

    render(
      <StrictMode>
        <NestedOverlaysHarness />
      </StrictMode>
    );

    fireEvent.click(screen.getByText('Open Editor'));
    expect(pushSpy).toHaveBeenCalledTimes(1);
    expect(agonHistory.getPushedLayerIds().length).toBe(1);

    fireEvent.click(screen.getByText('Open Catalog'));
    fireEvent.click(screen.getByText('Open Muscle'));
    expect(agonHistory.getPushedLayerIds().length).toBe(3);

    // 1st Back pops Muscle only
    await simulateBrowserBack();
    expect(screen.queryByText('Muscle Active')).not.toBeInTheDocument();
    expect(screen.getByText('Catalog Active')).toBeInTheDocument();
    expect(screen.getByText('Editor Active')).toBeInTheDocument();

    // Reopen Muscle and close via UI button -> cleans up browser history entry
    fireEvent.click(screen.getByText('Open Muscle'));
    expect(agonHistory.getPushedLayerIds().length).toBe(3);
    fireEvent.click(screen.getByText('Close Muscle UI'));
    await flushMicrotasks();
    expect(agonHistory.getPushedLayerIds().length).toBe(2);

    // Next Back pops Catalog (proving no stale Muscle entry remained!)
    await simulateBrowserBack();
    expect(screen.queryByText('Catalog Active')).not.toBeInTheDocument();
    expect(screen.getByText('Editor Active')).toBeInTheDocument();

    // Next Back pops Editor
    await simulateBrowserBack();
    expect(screen.queryByText('Editor Active')).not.toBeInTheDocument();
    expect(agonHistory.getPushedLayerIds().length).toBe(0);
  });

  it('re-guards active layers that stay mounted on Back (e.g. active workout confirmation)', async () => {
    function GuardedWorkoutHarness() {
      const [workoutOpen, setWorkoutOpen] = useState(true);
      const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

      useHistoryLayer(workoutOpen, () => setConfirmDiscardOpen(true), 'workout');
      useHistoryLayer(confirmDiscardOpen, () => setConfirmDiscardOpen(false), 'confirm-discard');

      return (
        <div>
          {workoutOpen ? <span>Workout Running</span> : <span>Workout Exited</span>}
          {confirmDiscardOpen && (
            <div>
              <span>Discard Confirmation</span>
              <button
                onClick={() => {
                  setConfirmDiscardOpen(false);
                  setWorkoutOpen(false);
                }}
              >
                Confirm Exit
              </button>
            </div>
          )}
        </div>
      );
    }

    render(<GuardedWorkoutHarness />);
    expect(agonHistory.getPushedLayerIds().length).toBe(1);

    // Pressing Back during workout opens Discard Confirmation and keeps workout alive + guarded
    await simulateBrowserBack();
    expect(screen.getByText('Workout Running')).toBeInTheDocument();
    expect(screen.getByText('Discard Confirmation')).toBeInTheDocument();
    expect(agonHistory.getPushedLayerIds().length).toBe(2);

    // Pressing Back while Discard Confirmation is open dismisses only the confirmation
    await simulateBrowserBack();
    expect(screen.getByText('Workout Running')).toBeInTheDocument();
    expect(screen.queryByText('Discard Confirmation')).not.toBeInTheDocument();
    expect(agonHistory.getPushedLayerIds().length).toBe(1);

    // Pressing Back again re-opens Discard Confirmation
    await simulateBrowserBack();
    expect(screen.getByText('Discard Confirmation')).toBeInTheDocument();

    // Confirming Exit unmounts both layers in one commit and cleans up all history entries
    fireEvent.click(screen.getByText('Confirm Exit'));
    await flushMicrotasks();
    expect(screen.getByText('Workout Exited')).toBeInTheDocument();
    expect(agonHistory.getPushedLayerIds().length).toBe(0);
    expect(window.history.state).toEqual({
      __agon: true,
      route: 'app',
      tab: 'treino',
      layers: []
    });
  });

  it('replaces overlay history cleanly when navigating tabs while a menu/overlay is open', async () => {
    function MenuAndTabHarness() {
      const [menuOpen, setMenuOpen] = useState(false);
      const [tab, setTab] = useState(() => agonHistory.getSnapshot().tab);

      React.useEffect(() => agonHistory.subscribe((s) => setTab(s.tab)), []);
      useHistoryLayer(menuOpen, () => setMenuOpen(false), 'profile-menu');

      return (
        <div>
          <span>Tab: {tab}</span>
          <button onClick={() => setMenuOpen(true)}>Open Menu</button>
          {menuOpen && (
            <button
              onClick={() => {
                setMenuOpen(false);
                agonHistory.navigateTab('progresso');
              }}
            >
              Go Profile
            </button>
          )}
        </div>
      );
    }

    render(<MenuAndTabHarness />);
    fireEvent.click(screen.getByText('Open Menu'));
    expect(agonHistory.getPushedLayerIds().length).toBe(1);

    fireEvent.click(screen.getByText('Go Profile'));
    await flushMicrotasks();

    expect(window.location.pathname).toBe('/app/evolucao');
    expect(screen.getByText('Tab: progresso')).toBeInTheDocument();
    expect(agonHistory.getPushedLayerIds().length).toBe(0);

    // Pressing Back returns directly to Hoje (/app) with menu closed
    await simulateBrowserBack();
    expect(window.location.pathname).toBe('/app');
    expect(screen.getByText('Tab: treino')).toBeInTheDocument();
  });

  it('integrates with Capacitor Android hardware back button properly', () => {
    const backSpy = vi.spyOn(window.history, 'back').mockImplementation(() => {});

    // When root tab 'treino' with no layers and canGoBack=false -> returns false so App.exitApp() runs
    expect(agonHistory.handleHardwareBack(false)).toBe(false);
    expect(backSpy).not.toHaveBeenCalled();

    // When canGoBack=true -> delegates to window.history.back() and returns true
    expect(agonHistory.handleHardwareBack(true)).toBe(true);
    expect(backSpy).toHaveBeenCalledTimes(1);

    // When on secondary tab without WebView history (canGoBack=false) -> falls back to 'treino'
    backSpy.mockClear();
    agonHistory.navigateTab('mapa', { replace: true });
    expect(agonHistory.getSnapshot().tab).toBe('mapa');
    expect(agonHistory.handleHardwareBack(false)).toBe(true);
    expect(agonHistory.getSnapshot().tab).toBe('treino');
    expect(window.location.pathname).toBe('/app');
  });
});
