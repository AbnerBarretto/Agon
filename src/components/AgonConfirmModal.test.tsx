import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { AgonConfirmModal } from './AgonConfirmModal';
import { agonHistory } from '../utils/historyStack';

describe('AgonConfirmModal', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/app');
    agonHistory.resetForTests();
    agonHistory.initialize();
  });

  it('does not render when isOpen is false', () => {
    const { container } = render(
      <AgonConfirmModal modal={{ isOpen: false, title: 'Hidden', message: 'Nope' }} onClose={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders title, message and invokes confirm and cancel callbacks', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const onClose = vi.fn();

    render(
      <AgonConfirmModal
        modal={{
          isOpen: true,
          type: 'info',
          title: 'Iniciar Peito & Tríceps?',
          message: '6 exercícios configurados.',
          confirmText: 'Continuar',
          cancelText: 'Cancelar',
          onConfirm,
          onCancel
        }}
        onClose={onClose}
      />
    );

    expect(screen.getByText('Iniciar Peito & Tríceps?')).toBeInTheDocument();
    expect(screen.getByText('6 exercícios configurados.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('closes and calls onCancel when Browser Back (popstate) is triggered', async () => {
    const onCancel = vi.fn();
    const onClose = vi.fn();

    render(
      <AgonConfirmModal
        modal={{
          isOpen: true,
          type: 'danger',
          title: 'Excluir rotina?',
          message: 'Essa ação removerá a ficha.',
          confirmText: 'Excluir',
          cancelText: 'Cancelar',
          onCancel
        }}
        onClose={onClose}
      />
    );

    await act(async () => {
      window.history.back();
      await new Promise((r) => setTimeout(r, 25));
    });

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
