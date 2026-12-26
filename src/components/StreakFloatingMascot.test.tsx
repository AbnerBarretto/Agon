import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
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
  it('renders at-risk floating mascot, expands speech bubble on tap, closes bubble via X, triggers CTA, and dismisses', () => {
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

    fireEvent.click(screen.getByRole('button', { name: gentleAlert.title }));
    expect(screen.getByText(gentleAlert.body)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Fechar detalhes' }));
    expect(screen.queryByText(gentleAlert.body)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: gentleAlert.title }));
    fireEvent.click(screen.getByRole('button', { name: /Treinar agora/i }));
    expect(onStartWorkout).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Dispensar aviso' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders all mascot moods (on_fire, at_risk, zero, celebrate, focus) and triggers wink/spin Easter egg on click', () => {
    vi.useFakeTimers();

    const { container: onFire } = render(<AgonStreakMascot mood="on_fire" size={58} />);
    const svg = onFire.querySelector('svg')!;
    expect(svg.getAttribute('data-mascot-mood')).toBe('on_fire');
    expect(onFire.querySelector('radialGradient')).toBeTruthy();
    expect(onFire.querySelector('.agon-mascot-shadow.agon-shadow-idle-lively')).toBeTruthy();
    expect(onFire.querySelector('.agon-mascot-headband-knot')).toBeTruthy();
    expect(onFire.querySelector('.agon-emblem-pulse')).toBeTruthy();

    // 1st click triggers wink Easter egg
    fireEvent.click(svg);
    expect(svg.getAttribute('data-easter-egg')).toBe('wink');
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(svg.getAttribute('data-easter-egg')).toBe('none');

    // 2nd click triggers quick spin Easter egg
    fireEvent.click(svg);
    expect(svg.getAttribute('data-easter-egg')).toBe('spin');
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(svg.getAttribute('data-easter-egg')).toBe('none');

    const { container: atRisk } = render(<AgonStreakMascot mood="at_risk" size={58} />);
    expect(atRisk.querySelector('.agon-mascot-sweat')).toBeTruthy();
    expect(atRisk.querySelector('.agon-emblem-amber-blink')).toBeTruthy();

    const { container: zero } = render(<AgonStreakMascot mood="zero" size={58} />);
    expect(zero.querySelector('.agon-mascot-zero')).toBeTruthy();

    const { container: celebrate } = render(<AgonStreakMascot mood="celebrate" size={58} />);
    expect(celebrate.querySelector('.agon-mascot-particles')).toBeTruthy();

    const { container: focus } = render(<AgonStreakMascot mood="focus" size={32} />);
    expect(focus.querySelector('.agon-mascot-focus-breathe')).toBeTruthy();

    // Localized urgent badge checks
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

    vi.useRealTimers();
  });
});
