import React from 'react';
import { Timer, X } from 'lucide-react';

interface FloatingRestTimerProps {
  exerciseName?: string;
  remainingSeconds: number;
  totalSeconds: number;
  onAddSeconds: (seconds: number) => void;
  onSubtractSeconds: (seconds: number) => void;
  onDismiss: () => void;
}

export const FloatingRestTimer: React.FC<FloatingRestTimerProps> = ({
  exerciseName,
  remainingSeconds,
  totalSeconds,
  onAddSeconds,
  onSubtractSeconds,
  onDismiss
}) => {
  if (remainingSeconds <= 0) return null;

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const pct = totalSeconds > 0 ? Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100)) : 0;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '66px', // Acima da barra de navegação inferior (.gymtrack-bottom-nav)
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 24px)',
        maxWidth: '416px',
        zIndex: 65,
        backgroundColor: '#12151D',
        border: '1px solid rgba(41, 121, 255, 0.45)',
        borderRadius: '16px',
        padding: '10px 14px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.85), 0 0 16px rgba(41, 121, 255, 0.22)',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        animation: 'slideUp 0.2s ease-out'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        {/* Esquerda: Ícone + Exercício + Tempo Decrescendo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            backgroundColor: 'rgba(41, 121, 255, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-blue)',
            flexShrink: 0
          }}>
            <Timer size={19} strokeWidth={2.5} />
          </div>

          <div style={{ minWidth: 0 }}>
            <span style={{
              fontSize: '0.68rem',
              color: 'var(--text-secondary)',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.4px',
              display: 'block',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              {exerciseName ? `Descanso • ${exerciseName}` : 'Descanso em andamento'}
            </span>
            <div style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.45rem',
              fontWeight: 900,
              color: remainingSeconds <= 5 ? '#FF334B' : '#FFFFFF',
              letterSpacing: '0.5px',
              lineHeight: 1.1,
              transition: 'color 0.2s ease'
            }}>
              {formatted}
            </div>
          </div>
        </div>

        {/* Direita: Controles -15, +15 e Encerrar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          {/* Botão -15s */}
          <button
            type="button"
            onClick={() => onSubtractSeconds(15)}
            style={{
              backgroundColor: '#1E2330',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '8px',
              padding: '6px 8px',
              color: '#FFFFFF',
              fontSize: '0.74rem',
              fontWeight: 800,
              cursor: 'pointer',
              fontFamily: 'var(--font-display)',
              transition: 'all 0.15s ease'
            }}
            title="Diminuir 15 segundos"
          >
            -15s
          </button>

          {/* Botão +15s */}
          <button
            type="button"
            onClick={() => onAddSeconds(15)}
            style={{
              backgroundColor: '#1E2330',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '8px',
              padding: '6px 8px',
              color: '#FFFFFF',
              fontSize: '0.74rem',
              fontWeight: 800,
              cursor: 'pointer',
              fontFamily: 'var(--font-display)',
              transition: 'all 0.15s ease'
            }}
            title="Aumentar 15 segundos"
          >
            +15s
          </button>

          {/* Botão Encerrar */}
          <button
            type="button"
            onClick={onDismiss}
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '8px',
              padding: '6px 10px',
              color: '#EF4444',
              fontSize: '0.74rem',
              fontWeight: 800,
              cursor: 'pointer',
              fontFamily: 'var(--font-display)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease'
            }}
            title="Encerrar descanso agora"
          >
            <X size={12} strokeWidth={2.5} />
            Encerrar
          </button>
        </div>
      </div>

      {/* Barra de Progresso Fina */}
      <div style={{ width: '100%', height: '3px', backgroundColor: '#212634', borderRadius: '2px', overflow: 'hidden' }}>
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            backgroundColor: pct < 20 ? '#FF334B' : 'var(--accent-blue)',
            transition: 'width 0.3s ease, background-color 0.3s ease'
          }}
        />
      </div>
    </div>
  );
};
