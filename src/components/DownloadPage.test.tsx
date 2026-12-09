import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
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
});
