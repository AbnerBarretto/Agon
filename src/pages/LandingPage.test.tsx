import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { resolveAppRoute } from '../utils/routing';
import { LandingPage } from './LandingPage';
import { PrivacyPolicyPage, DeleteAccountPage } from './LegalPages';

describe('resolveAppRoute (unified routing)', () => {
  it('routes web browser visitors to landing, app, download, and legal pages', () => {
    expect(resolveAppRoute('/', '')).toBe('landing');
    expect(resolveAppRoute('/app', '')).toBe('app');
    expect(resolveAppRoute('/app/treino', '')).toBe('app');
    expect(resolveAppRoute('/download', '')).toBe('download');
    expect(resolveAppRoute('/install', '')).toBe('download');
    expect(resolveAppRoute('/', '?install=1')).toBe('download');
    expect(resolveAppRoute('/privacidade', '')).toBe('privacy');
    expect(resolveAppRoute('/excluir-conta', '')).toBe('delete-account');
  });

  it('opens directly into the app on native Android (Capacitor) or installed PWA', () => {
    expect(resolveAppRoute('/', '', { isNative: true })).toBe('app');
    expect(resolveAppRoute('/', '', { isStandalone: true })).toBe('app');
    expect(resolveAppRoute('/privacidade', '', { isNative: true })).toBe('privacy');
  });
});

describe('LandingPage & LegalPages', () => {
  it('renders unified landing page and triggers app/legal navigation', () => {
    const onOpenApp = vi.fn();
    const onNavigate = vi.fn();

    render(<LandingPage isLoggedIn={false} onOpenApp={onOpenApp} onNavigate={onNavigate} />);

    expect(screen.getByText(/Treine com Foco\./i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Abrir Web App/i }));
    expect(onOpenApp).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('link', { name: /Política de Privacidade/i }));
    expect(onNavigate).toHaveBeenCalledWith('/privacidade');

    fireEvent.click(screen.getByRole('link', { name: /Excluir Conta/i }));
    expect(onNavigate).toHaveBeenCalledWith('/excluir-conta');
  });

  it('renders privacy policy and account deletion pages required by Google Play', () => {
    const { rerender } = render(<PrivacyPolicyPage onNavigate={vi.fn()} onOpenApp={vi.fn()} />);
    expect(screen.getByText(/Política de Privacidade — Agon/i)).toBeInTheDocument();

    rerender(<DeleteAccountPage onNavigate={vi.fn()} onOpenApp={vi.fn()} />);
    expect(screen.getByText(/Exclusão de Conta e Dados — Agon/i)).toBeInTheDocument();
  });

  it('keeps header and footer full-width edge-to-edge without centered max-width caps', () => {
    const { container } = render(
      <LandingPage isLoggedIn={false} onOpenApp={vi.fn()} onNavigate={vi.fn()} />
    );

    const headerInner = container.querySelector('.agon-landing-header-inner');
    const footerInner = container.querySelector('.agon-landing-footer-inner');

    expect(headerInner).not.toBeNull();
    expect(footerInner).not.toBeNull();

    const headerStyle = window.getComputedStyle(headerInner!);
    const footerStyle = window.getComputedStyle(footerInner!);

    expect(headerStyle.width).toBe('100%');
    expect(headerStyle.maxWidth).toBe('none');
    expect(footerStyle.width).toBe('100%');
    expect(footerStyle.maxWidth).toBe('none');
  });
});
