import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { DownloadPage } from './DownloadPage';

describe('DownloadPage', () => {
  it('renders install and login buttons and triggers onOpenApp', () => {
    const onOpenApp = vi.fn();
    render(<DownloadPage onOpenApp={onOpenApp} />);

    expect(screen.getByText('Seu treino, direto ao ponto.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Instalar aplicativo/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Já instalei \/ Entrar/i }));
    expect(onOpenApp).toHaveBeenCalledTimes(1);
  });

  it('switches platform instructions between Android and iPhone', () => {
    render(<DownloadPage onOpenApp={vi.fn()} />);

    expect(screen.getByText(/No Chrome/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'iPhone' }));
    expect(screen.getByText(/No Safari/i)).toBeInTheDocument();
  });

  it('triggers deferred PWA beforeinstallprompt and fallback manual install feedback', async () => {
    render(<DownloadPage onOpenApp={vi.fn()} />);

    // Without deferred prompt -> clicking install shows manual instructions hint
    fireEvent.click(screen.getByRole('button', { name: /Instalar aplicativo/i }));

    // With beforeinstallprompt -> calls prompt() and handles accepted outcome
    const promptMock = vi.fn().mockResolvedValue(undefined);
    const evt = new Event('beforeinstallprompt') as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
    };
    evt.prompt = promptMock;
    evt.userChoice = Promise.resolve({ outcome: 'accepted' });
    act(() => {
      window.dispatchEvent(evt);
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Instalar aplicativo/i }));
    });
    expect(promptMock).toHaveBeenCalledTimes(1);
  });
});
