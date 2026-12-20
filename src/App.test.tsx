import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { App } from './App';
import './index.css';
import { AgonStorageService } from './services/storage';
import { AgonCloudSync } from './services/supabaseClient';
import { agonHistory } from './utils/historyStack';

vi.mock('body-muscles', () => ({
  BodyChart: class {
    update() {}
    destroy() {}
  },
  ViewSide: { FRONT: 'front', BACK: 'back' }
}));

async function triggerBack() {
  await act(async () => {
    window.history.back();
    await new Promise((r) => setTimeout(r, 25));
  });
}

async function triggerForward() {
  await act(async () => {
    window.history.forward();
    await new Promise((r) => setTimeout(r, 25));
  });
}

describe('App full History API (pushState + popstate) navigation', () => {
  beforeEach(() => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    vi.spyOn(AgonStorageService, 'hydrateFromDatabase').mockResolvedValue();
    window.scrollTo = vi.fn();
    AgonStorageService.initializeDefaults();
    AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');
    window.history.replaceState(null, '', '/');
    agonHistory.resetForTests();
  });

  it('navigates Landing -> App tabs -> Back/Forward across routes and tabs (without Evolução in footer)', async () => {
    render(<App />);

    // Starts on LandingPage at '/'
    expect(window.location.pathname).toBe('/');
    expect(screen.getByText(/Treine com Foco\./i)).toBeInTheDocument();

    // Open & close Landing install dialog via Browser Back
    fireEvent.click(screen.getByRole('button', { name: /Instalar App/i }));
    expect(agonHistory.getPushedLayerIds().length).toBe(1);
    await triggerBack();
    expect(agonHistory.getPushedLayerIds().length).toBe(0);
    expect(window.location.pathname).toBe('/');

    // Navigate to Privacy Policy ('/privacidade') and return via Browser Back
    fireEvent.click(screen.getByRole('link', { name: /Política de Privacidade/i }));
    expect(window.location.pathname).toBe('/privacidade');
    expect(screen.getByText(/Política de Privacidade — Agon/i)).toBeInTheDocument();
    await triggerBack();
    expect(window.location.pathname).toBe('/');

    // Navigate to App ('/app')
    fireEvent.click(screen.getByRole('button', { name: /Continuar treino/i }));
    expect(window.location.pathname).toBe('/app');
    expect(screen.getByText('Olá, Abner')).toBeInTheDocument();

    // Footer must have Hoje, Rotinas, Corpo — and NOT Evolução, and be centered (auto columns, not 4 fixed)
    const bottomNav = screen.getByRole('navigation', { name: /Navegação principal/i });
    expect(bottomNav).not.toHaveTextContent('Evolução');
    const bottomNavInner = bottomNav.querySelector('.agon-bottom-nav-inner');
    expect(bottomNavInner).not.toBeNull();
    const navStyle = window.getComputedStyle(bottomNavInner!);
    expect(navStyle.gridAutoFlow).toBe('column');
    expect(navStyle.gridTemplateColumns).not.toContain('repeat(4');

    // Navigate across footer tabs: Rotinas -> Corpo
    fireEvent.click(screen.getByRole('button', { name: /Rotinas/i }));
    expect(window.location.pathname).toBe('/app/rotinas');
    expect(screen.getByRole('heading', { name: 'Rotinas' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Corpo/i }));
    expect(window.location.pathname).toBe('/app/corpo');
    expect(screen.getByRole('heading', { name: 'Corpo' })).toBeInTheDocument();

    // Browser Back unwinds Corpo -> Rotinas -> Hoje -> Landing
    await triggerBack();
    expect(window.location.pathname).toBe('/app/rotinas');
    expect(screen.getByRole('heading', { name: 'Rotinas' })).toBeInTheDocument();

    // Browser Forward moves back to Corpo
    await triggerForward();
    expect(window.location.pathname).toBe('/app/corpo');
    expect(screen.getByRole('heading', { name: 'Corpo' })).toBeInTheDocument();

    // Back twice to Hoje (/app), then once more to Landing (/)
    await triggerBack();
    await triggerBack();
    expect(window.location.pathname).toBe('/app');
    expect(screen.getByText('Olá, Abner')).toBeInTheDocument();

    await triggerBack();
    expect(window.location.pathname).toBe('/');
    expect(screen.getByText(/Treine com Foco\./i)).toBeInTheDocument();
  });

  it('closes profile menu on Browser Back, and navigates cleanly via Meu perfil', async () => {
    window.history.replaceState(null, '', '/app');
    render(<App />);

    expect(screen.getByText('Olá, Abner')).toBeInTheDocument();

    // Open profile menu -> Back closes menu without leaving Hoje
    fireEvent.click(screen.getByRole('button', { name: /Abrir menu do perfil/i }));
    expect(screen.getByRole('button', { name: /Meu perfil/i })).toBeInTheDocument();

    await triggerBack();
    expect(screen.queryByRole('button', { name: /Meu perfil/i })).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/app');

    // Open profile menu -> click "Meu perfil" -> lands on /app/evolucao, Back returns to /app
    fireEvent.click(screen.getByRole('button', { name: /Abrir menu do perfil/i }));
    fireEvent.click(screen.getByRole('button', { name: /Meu perfil/i }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 25));
    });

    expect(window.location.pathname).toBe('/app/evolucao');
    expect(screen.getByRole('heading', { name: 'Evolução' })).toBeInTheDocument();

    await triggerBack();
    expect(window.location.pathname).toBe('/app');
    expect(screen.getByText('Olá, Abner')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Meu perfil/i })).not.toBeInTheDocument();

    // Switch language to EN-US from profile menu -> translates bottom nav and greeting
    fireEvent.click(screen.getByRole('button', { name: /Abrir menu do perfil/i }));
    fireEvent.click(screen.getByRole('button', { name: 'EN-US' }));
    expect(screen.getByText('Hey, Abner')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Routines' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Body' })).toBeInTheDocument();
  });
});
