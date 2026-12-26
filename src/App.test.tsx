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

  it('navigates Landing -> App tabs -> Back/Forward across routes and tabs (with Evolução in footer and Corpo inside Evolução)', async () => {
    render(<App />);

    // Starts on LandingPage at '/'
    expect(window.location.pathname).toBe('/');
    expect(await screen.findByText(/Treine com Foco\./i)).toBeInTheDocument();

    // Open & close Landing install dialog via Browser Back
    fireEvent.click(screen.getByRole('button', { name: /Instalar App/i }));
    expect(agonHistory.getPushedLayerIds().length).toBe(1);
    await triggerBack();
    expect(agonHistory.getPushedLayerIds().length).toBe(0);
    expect(window.location.pathname).toBe('/');

    // Navigate to Privacy Policy ('/privacidade') and return via Browser Back
    fireEvent.click(screen.getByRole('link', { name: /Política de Privacidade/i }));
    expect(window.location.pathname).toBe('/privacidade');
    expect(await screen.findByText(/Política de Privacidade — Agon/i)).toBeInTheDocument();
    await triggerBack();
    expect(window.location.pathname).toBe('/');

    // Navigate to App ('/app')
    fireEvent.click(screen.getByRole('button', { name: /Continuar treino/i }));
    expect(window.location.pathname).toBe('/app');
    expect(screen.getByText('Olá, Abner')).toBeInTheDocument();

    // Footer must have Hoje, Rotinas, Evolução (with Corpo moved inside Evolução)
    const bottomNav = screen.getByRole('navigation', { name: /Navegação principal/i });
    expect(bottomNav).toHaveTextContent('Evolução');
    expect(bottomNav).not.toHaveTextContent('Corpo');
    const bottomNavInner = bottomNav.querySelector('.agon-bottom-nav-inner');
    expect(bottomNavInner).not.toBeNull();
    const navStyle = window.getComputedStyle(bottomNavInner!);
    expect(navStyle.gridAutoFlow).toBe('column');
    expect(navStyle.gridTemplateColumns).not.toContain('repeat(4');

    // Navigate across footer tabs: Rotinas -> Evolução (and switch to Corpo sub-tab inside Evolução)
    fireEvent.click(screen.getByRole('button', { name: /Rotinas/i }));
    expect(window.location.pathname).toBe('/app/rotinas');
    expect(await screen.findByRole('heading', { name: 'Rotinas' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Evolução/i }));
    expect(window.location.pathname).toBe('/app/evolucao');
    expect(await screen.findByRole('heading', { name: 'Evolução' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Corpo' }));
    expect(screen.getByRole('heading', { name: 'Corpo' })).toBeInTheDocument();

    // Browser Back unwinds Evolução -> Rotinas -> Hoje -> Landing
    await triggerBack();
    expect(window.location.pathname).toBe('/app/rotinas');
    expect(screen.getByRole('heading', { name: 'Rotinas' })).toBeInTheDocument();

    // Browser Forward moves back to Evolução
    await triggerForward();
    expect(window.location.pathname).toBe('/app/evolucao');
    expect(screen.getByRole('heading', { name: 'Evolução' })).toBeInTheDocument();

    // Back twice to Hoje (/app), then once more to Landing (/)
    await triggerBack();
    await triggerBack();
    expect(window.location.pathname).toBe('/app');
    expect(screen.getByText('Olá, Abner')).toBeInTheDocument();

    await triggerBack();
    expect(window.location.pathname).toBe('/');
    expect(screen.getByText(/Treine com Foco\./i)).toBeInTheDocument();
  });

  it('navigates directly to Profile on User icon click, swaps to Settings gear, and switches language via dropdown', async () => {
    window.history.replaceState(null, '', '/app');
    render(<App />);

    expect(screen.getByText('Olá, Abner')).toBeInTheDocument();

    // Clicking Profile icon redirects immediately to /app/evolucao (no intermediate menu)
    fireEvent.click(screen.getByRole('button', { name: /Meu perfil/i }));
    expect(window.location.pathname).toBe('/app/evolucao');
    expect(await screen.findByRole('heading', { name: 'Evolução' })).toBeInTheDocument();

    // Topbar now shows Settings gear instead of Profile icon
    const settingsBtn = screen.getByRole('button', { name: /Configurações/i });
    fireEvent.click(settingsBtn);

    // Flat Settings hub opens with search bar, Account Hub, Privacy, and Support topics
    expect(screen.getByRole('heading', { name: 'Configurações' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Pesquisar' })).toBeInTheDocument();
    expect(screen.getByText(/Política de Privacidade/i)).toBeInTheDocument();
    expect(screen.getByText(/Armazenamento local e offline/i)).toBeInTheDocument();
    expect(screen.getByText(/Ajuda e importação/i)).toBeInTheDocument();

    // Navigate into Appearance subpage and toggle Dark -> Light, then unwind via Back
    fireEvent.click(screen.getByRole('button', { name: /Aparência/i }));
    expect(screen.getByRole('heading', { name: 'Aparência' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Escuro' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Claro' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    await triggerBack();
    expect(screen.getByRole('heading', { name: 'Configurações' })).toBeInTheDocument();

    // Navigate Settings -> Account Hub -> Security & Privacy, then unwind step-by-step via Back
    fireEvent.click(screen.getByRole('button', { name: /Central da Conta/i }));
    expect(screen.getByRole('heading', { name: 'Central da Conta' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Segurança e privacidade/i }));
    expect(screen.getByRole('heading', { name: 'Segurança e privacidade' })).toBeInTheDocument();
    await triggerBack();
    expect(screen.getByRole('heading', { name: 'Central da Conta' })).toBeInTheDocument();
    await triggerBack();
    expect(screen.getByRole('heading', { name: 'Configurações' })).toBeInTheDocument();

    // Search filter narrows down items in real time
    fireEvent.change(screen.getByRole('searchbox', { name: 'Pesquisar' }), { target: { value: 'hevy' } });
    expect(screen.getByText(/Ajuda e importação/i)).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Pesquisar' }), { target: { value: '' } });

    // Language dropdown inside Settings: click current language -> dropbar opens -> pick English (US)
    fireEvent.click(screen.getByRole('button', { name: /Idioma: Português \(BR\)/i }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /English \(US\)/i }));
    expect(screen.getByRole('heading', { name: 'Progress' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();

    // Allow history layer shrink reconciliation for the closed language dropdown to settle
    await act(async () => {
      await new Promise((r) => setTimeout(r, 25));
    });

    // Browser Back closes Settings page first, then returns to /app (Today)
    await triggerBack();
    expect(window.location.pathname).toBe('/app/evolucao');
    await triggerBack();
    expect(window.location.pathname).toBe('/app');
    expect(screen.getByText('Hey, Abner')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Routines' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Progress' })).toBeInTheDocument();
  });
});
