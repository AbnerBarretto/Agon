import React, { useState, useEffect } from 'react';
import { Play, Pause, Plus, RotateCcw, X, Bell } from 'lucide-react';
import SoundService from '../utils/audio';

interface RestTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RestTimerModal: React.FC<RestTimerModalProps> = ({ isOpen, onClose }) => {
  const [totalSeconds, setTotalSeconds] = useState(60);
  const [remainingSeconds, setRemainingSeconds] = useState(60);
  const [isRunning, setIsRunning] = useState(true);

  // Efeito do timer
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    if (isOpen && isRunning && remainingSeconds > 0) {
      interval = setInterval(() => {
        setRemainingSeconds(prev => {
          if (prev <= 4 && prev > 1) {
            SoundService.playTick();
          }
          if (prev <= 1) {
            SoundService.playFinishAlert();
            setIsRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isOpen, isRunning, remainingSeconds]);

  if (!isOpen) return null;

  const setPreset = (sec: number) => {
    setTotalSeconds(sec);
    setRemainingSeconds(sec);
    setIsRunning(true);
  };

  const addThirtySeconds = () => {
    setTotalSeconds(prev => prev + 30);
    setRemainingSeconds(prev => prev + 30);
  };

  const resetTimer = () => {
    setRemainingSeconds(totalSeconds);
    setIsRunning(true);
  };

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const progressPercent = totalSeconds > 0 ? ((totalSeconds - remainingSeconds) / totalSeconds) * 100 : 100;

  return (
    <div className="modal-overlay" style={{ alignItems: 'center', padding: '16px' }}>
      <div 
        className="modal-content agon-card"
        style={{
          maxWidth: '380px',
          margin: 'auto',
          borderRadius: '24px',
          border: '1px solid rgba(255, 51, 75, 0.35)',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.9), 0 0 30px rgba(255, 51, 75, 0.15)',
          textAlign: 'center',
          position: 'relative'
        }}
      >
        {/* Botão de Fechar */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'var(--bg-tertiary)',
            border: 'none',
            color: 'var(--text-secondary)',
            borderRadius: '50%',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <X size={18} />
        </button>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--accent-crimson)', marginBottom: '8px' }}>
          <Bell size={18} />
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Cronômetro de Descanso
          </span>
        </div>

        {/* Display Circular de Tempo */}
        <div style={{ position: 'relative', width: '200px', height: '200px', margin: '20px auto' }}>
          <svg width="200" height="200" viewBox="0 0 200 200" style={{ transform: 'rotate(-90deg)' }}>
            <circle
              cx="100"
              cy="100"
              r="86"
              fill="none"
              stroke="rgba(255, 255, 255, 0.06)"
              strokeWidth="10"
            />
            <circle
              cx="100"
              cy="100"
              r="86"
              fill="none"
              stroke="url(#timerGrad)"
              strokeWidth="10"
              strokeDasharray={540}
              strokeDashoffset={540 - (540 * (100 - progressPercent)) / 100}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.8s ease' }}
            />
            <defs>
              <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FF334B" />
                <stop offset="100%" stopColor="#FFB800" />
              </linearGradient>
            </defs>
          </svg>

          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <span style={{
              fontFamily: 'var(--font-display)',
              fontSize: '3.2rem',
              fontWeight: 800,
              color: remainingSeconds === 0 ? 'var(--accent-emerald)' : '#FFFFFF',
              letterSpacing: '1px',
              lineHeight: 1
            }}>
              {formattedTime}
            </span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              {remainingSeconds === 0 ? 'DESCANSO FINALIZADO!' : 'RECUPERANDO ENERGIA'}
            </span>
          </div>
        </div>

        {/* Presets Rápidos */}
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginBottom: '20px' }}>
          {[30, 60, 90, 120].map((sec) => (
            <button
              key={sec}
              onClick={() => setPreset(sec)}
              style={{
                background: totalSeconds === sec ? 'rgba(255, 51, 75, 0.2)' : 'var(--bg-tertiary)',
                color: totalSeconds === sec ? 'var(--accent-crimson)' : 'var(--text-secondary)',
                border: totalSeconds === sec ? '1px solid var(--accent-crimson)' : '1px solid var(--border-subtle)',
                borderRadius: '10px',
                padding: '6px 12px',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              {sec}s
            </button>
          ))}
        </div>

        {/* Ações de Controle */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
          <button
            onClick={resetTimer}
            className="btn-secondary"
            style={{ flex: 1, padding: '12px' }}
            title="Reiniciar"
          >
            <RotateCcw size={18} />
          </button>

          <button
            onClick={() => setIsRunning(!isRunning)}
            className="btn-primary"
            style={{ flex: 2, padding: '12px', background: isRunning ? 'var(--bg-tertiary)' : 'var(--grad-agon)' }}
          >
            {isRunning ? (
              <>
                <Pause size={18} />
                Pausar
              </>
            ) : (
              <>
                <Play size={18} />
                Continuar
              </>
            )}
          </button>

          <button
            onClick={addThirtySeconds}
            className="btn-secondary"
            style={{ flex: 1, padding: '12px' }}
            title="+30 segundos"
          >
            <Plus size={18} />
            30s
          </button>
        </div>
      </div>
    </div>
  );
};
