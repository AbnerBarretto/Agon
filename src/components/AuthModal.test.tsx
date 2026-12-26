import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthModal } from './AuthModal';
import { AgonCloudSync } from '../services/supabaseClient';

describe('AuthModal', () => {
  it('validates empty fields, password length, LGPD consent, and registers a new user', async () => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    const onSuccess = vi.fn();
    const onNavigate = vi.fn();
    render(<AuthModal onSuccess={onSuccess} onNavigate={onNavigate} />);

    fireEvent.click(screen.getByRole('button', { name: /Entrar no NoxarFit/i }));
    expect(await screen.findByText(/Preencha seu e-mail e sua senha/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    fireEvent.change(screen.getByPlaceholderText('Ex: Lucas'), { target: { value: 'Abner' } });
    fireEvent.change(screen.getByPlaceholderText('seu@email.com'), { target: { value: 'abner@test.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: '123456' } });

    // Short password (< 8) is rejected
    fireEvent.click(screen.getByRole('button', { name: /Criar conta e começar/i }));
    expect(await screen.findByText(/pelo menos 8 caracteres/i)).toBeInTheDocument();

    // Strong password without LGPD consent is rejected
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: '12345678' } });
    fireEvent.click(screen.getByRole('button', { name: /Criar conta e começar/i }));
    expect(await screen.findByText(/Aceite os Termos de Uso/i)).toBeInTheDocument();

    // Links to Terms and Privacy navigate properly
    fireEvent.click(screen.getByRole('link', { name: /Termos de Uso/i }));
    expect(onNavigate).toHaveBeenCalledWith('/termos');
    fireEvent.click(screen.getByRole('link', { name: /Política de Privacidade/i }));
    expect(onNavigate).toHaveBeenCalledWith('/privacidade');

    // Accept LGPD consent and register
    fireEvent.click(screen.getByRole('checkbox', { name: /Aceitar Termos de Uso/i }));
    fireEvent.click(screen.getByRole('button', { name: /Criar conta e começar/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
    expect(onSuccess.mock.calls[0][0].name).toBe('Abner');
    expect(onSuccess.mock.calls[0][0].privacyPolicyVersion).toBe('2026-12');
    expect(onSuccess.mock.calls[0][0].privacyAcceptedAt).toBeTruthy();
  });

  it('handles login flow, missing name validation, and invalid password error', async () => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    const onSuccess = vi.fn();
    render(<AuthModal onSuccess={onSuccess} />);

    // Register without name shows validation error
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    fireEvent.change(screen.getByPlaceholderText('seu@email.com'), { target: { value: 'login@test.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: '12345678' } });
    fireEvent.click(screen.getByRole('button', { name: /Criar conta e começar/i }));
    expect(await screen.findByText(/Informe seu nome|nome/i)).toBeInTheDocument();

    // Register with valid name, password & LGPD consent
    fireEvent.change(screen.getByPlaceholderText('Ex: Lucas'), { target: { value: 'Abner' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Aceitar Termos de Uso/i }));
    fireEvent.click(screen.getByRole('button', { name: /Criar conta e começar/i }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));

    // Switch to login mode and try wrong password
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    fireEvent.change(screen.getByPlaceholderText('seu@email.com'), { target: { value: 'login@test.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: /Entrar no NoxarFit/i }));
    expect(await screen.findByText(/Conta não encontrada|incorretos/i)).toBeInTheDocument();

    // Login with correct password
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: '12345678' } });
    fireEvent.click(screen.getByRole('button', { name: /Entrar no NoxarFit/i }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(2));
  });
});
