import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthModal } from './AuthModal';
import { AgonCloudSync } from '../services/supabaseClient';

describe('AuthModal', () => {
  it('validates empty fields and registers a new user', async () => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    const onSuccess = vi.fn();
    render(<AuthModal onSuccess={onSuccess} />);

    fireEvent.click(screen.getByRole('button', { name: /Entrar no Agon/i }));
    expect(await screen.findByText(/Preencha seu e-mail e sua senha/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    fireEvent.change(screen.getByPlaceholderText('Ex: Lucas'), { target: { value: 'Abner' } });
    fireEvent.change(screen.getByPlaceholderText('seu@email.com'), { target: { value: 'abner@test.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: '123456' } });

    fireEvent.click(screen.getByRole('button', { name: /Criar conta e começar/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
    expect(onSuccess.mock.calls[0][0].name).toBe('Abner');
  });

  it('handles login flow, missing name validation, and invalid password error', async () => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    const onSuccess = vi.fn();
    render(<AuthModal onSuccess={onSuccess} />);

    // Register without name shows validation error
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    fireEvent.change(screen.getByPlaceholderText('seu@email.com'), { target: { value: 'login@test.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: /Criar conta e começar/i }));
    expect(await screen.findByText(/Informe seu nome|nome/i)).toBeInTheDocument();

    // Register with valid name & password
    fireEvent.change(screen.getByPlaceholderText('Ex: Lucas'), { target: { value: 'Abner' } });
    fireEvent.click(screen.getByRole('button', { name: /Criar conta e começar/i }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));

    // Switch to login mode and try wrong password
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    fireEvent.change(screen.getByPlaceholderText('seu@email.com'), { target: { value: 'login@test.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: /Entrar no Agon/i }));
    expect(await screen.findByText(/Conta não encontrada|incorretos/i)).toBeInTheDocument();

    // Login with correct password
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: /Entrar no Agon/i }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(2));
  });
});
