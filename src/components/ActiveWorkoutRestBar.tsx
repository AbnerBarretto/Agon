import React from 'react';
import { Timer, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { formatWorkoutTimer } from '../services/workoutEngine';

interface ActiveWorkoutRestBarProps {
  restSecondsLeft: number;
  onAdjustRestTime: (deltaSeconds: number) => void;
  onStopRestTimer: () => void;
}

export const ActiveWorkoutRestBar: React.FC<ActiveWorkoutRestBarProps> = ({
  restSecondsLeft,
  onAdjustRestTime,
  onStopRestTimer,
}) => {
  const { t } = useI18n();

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 'calc(76px + var(--safe-bottom))',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 32px)',
        maxWidth: '480px',
        backgroundColor: 'var(--accent-primary)',
        color: 'var(--accent-contrast)',
        borderRadius: '18px',
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: 'var(--shadow-floating)',
        zIndex: 60,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Timer size={18} />
        <div>
          <span style={{ fontSize: '0.7rem', opacity: 0.75, display: 'block', lineHeight: 1 }}>
            {t('workout.active.restBarTitle')}
          </span>
          <span
            className="tabular-nums"
            style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800 }}
          >
            {formatWorkoutTimer(restSecondsLeft)}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <button
          type="button"
          onClick={() => onAdjustRestTime(-15)}
          style={{
            background: 'rgba(128,128,128,0.22)',
            color: 'inherit',
            border: 'none',
            borderRadius: '8px',
            padding: '6px 10px',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          -15s
        </button>
        <button
          type="button"
          onClick={() => onAdjustRestTime(15)}
          style={{
            background: 'rgba(128,128,128,0.22)',
            color: 'inherit',
            border: 'none',
            borderRadius: '8px',
            padding: '6px 10px',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          +15s
        </button>
        <button
          type="button"
          onClick={onStopRestTimer}
          style={{
            background: 'transparent',
            color: 'inherit',
            border: 'none',
            padding: '6px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
          }}
          title={t('workout.active.skipRest')}
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
};
