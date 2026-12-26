import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { StreakFloatingMascot } from './StreakFloatingMascot';
import { AgonStreakMascot } from './AgonStreakMascot';
import type { InAppStreakAlert } from '../services/notificationEngine';

const gentleAlert: InAppStreakAlert = {
  severity: 'gentle',
  title: 'Faz 2 dias desde seu último treino',
  body: 'Você ainda tem 1 dia de descanso restante na semana.',
  daysSinceLastWorkout: 2,
  currentStreakDays: 5,
  shieldsRemaining: 1
};

const urgentAlert: InAppStreakAlert = {
  severity: 'urgent',
  title: 'Sua sequência de 5 dias pode acabar hoje!',
  body: 'Seus dias de tolerância da semana acabaram.',
  daysSinceLastWorkout: 3,
  currentStreakDays: 5,
  shieldsRemaining: 0
};

describe('StreakFloatingMascot & AgonStreakMascot', () => {
  it('renders sad floating mascot, expands speech bubble on tap, triggers CTA, and dismisses via X', () => {
    const onStartWorkout = vi.fn();
    const onDismiss = vi.fn();

    render(
      <StreakFloatingMascot
        alert={gentleAlert}
        lang="pt-BR"
        actionLabel="Treinar agora"
        dismissLabel="Dispensar aviso"
        canStartWorkout={true}
        onStartWorkout={onStartWorkout}
        onDismiss={onDismiss}
      />
    );

    expect(screen.getByText('2 faltas')).toBeInTheDocument();
    expect(screen.queryByText(gentleAlert.body)).not.toBeInTheDocument();

    // Tap mascot to expand speech bubble
    fireEvent.click(screen.getByRole('button', { name: gentleAlert.title }));
    expect(screen.getByText(gentleAlert.body)).toBeInTheDocument();

    // Close speech bubble via its own close button (keeps mascot visible)
    fireEvent.click(screen.getByRole('button', { name: 'Fechar detalhes' }));
    expect(screen.queryByText(gentleAlert.body)).not.toBeInTheDocument();

    // Re-open and click CTA
    fireEvent.click(screen.getByRole('button', { name: gentleAlert.title }));
    fireEvent.click(screen.getByRole('button', { name: /Treinar agora/i }));
    expect(onStartWorkout).toHaveBeenCalledTimes(1);

    // Dismiss via minimalist X button
    fireEvent.click(screen.getByRole('button', { name: 'Dispensar aviso' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders urgent state across pt-BR, en-US, and es-ES and renders on_fire mascot SVG', () => {
    const { rerender } = render(
      <StreakFloatingMascot
        alert={urgentAlert}
        lang="en-US"
        actionLabel="Train now"
        dismissLabel="Dismiss"
        canStartWorkout={false}
        onStartWorkout={vi.fn()}
        onDismiss={vi.fn()}
      />
    );
    expect(screen.getByText('Last day!')).toBeInTheDocument();

    rerender(
      <StreakFloatingMascot
        alert={{ ...gentleAlert, daysSinceLastWorkout: 1 }}
        lang="es-ES"
        actionLabel="Entrenar"
        dismissLabel="Cerrar"
        canStartWorkout={false}
        onStartWorkout={vi.fn()}
        onDismiss={vi.fn()}
      />
    );
    expect(screen.getByText('1d sin ir')).toBeInTheDocument();

    const { container } = render(<AgonStreakMascot mood="on_fire" size={58} />);
    expect(container.querySelector('.agon-mascot-flame')).toBeTruthy();

    const { container: happyContainer } = render(<AgonStreakMascot mood="happy" size={58} />);
    expect(happyContainer.querySelector('.agon-mascot-blink')).toBeTruthy();
  });
});
