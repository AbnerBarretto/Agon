import React, { useState, useEffect } from 'react';
import { Timer, X, Play } from 'lucide-react';

interface ManualRestTimerModalProps {
  isOpen: boolean;
  exerciseName?: string;
  defaultSeconds?: number;
  onStart: (seconds: number) => void;
  onClose: () => void;
}

export const ManualRestTimerModal: React.FC<ManualRestTimerModalProps> = ({
  isOpen,
  exerciseName = '',
  defaultSeconds = 60,
  onStart,
  onClose
}) => {
  const [secondsInput, setSecondsInput] = useState<string>(String(defaultSeconds));

  useEffect(() => {
    if (isOpen) {
      setSecondsInput(String(defaultSeconds || 60));
    }
  }, [isOpen, defaultSeconds]);

  if (!isOpen) return null;

  const handleStart = () => {
    const val = parseInt(secondsInput) || 60;
    onStart(Math.max(5, val));
    onClose();
  };

  const PRESETS = [30, 45, 60, 90, 120, 180];

  return (
    <div className="modal-overlay" style={{ alignItems: 'center', padding: '16px', zIndex: 70 }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '360px',
          width: '100%',
          margin: 'auto',
          borderRadius: '20px',
          backgroundColor: '#12151D',
          border: '1px solid rgba(41, 121, 255, 0.3)',
          boxShadow: '0 12px 40px rgba(0, 0, 0, 0.9), 0 0 24px rgba(41, 121, 255, 0.15)',
          padding: '20px',
          position: 'relative'
        }}
      >
        {/* Fechar */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'none',
            border: 'none',
            color: '#8E95A5',
            cursor: 'pointer',
            padding: '4px'
          }}
        >
          <X size={18} />
        </button>

        {/* Cabeçalho */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            backgroundColor: 'rgba(41, 121, 255, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-blue)'
          }}>
            <Timer size={18} strokeWidth={2.5} />
          </div>
          <div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
              Descanso do Exercício
            </h3>
            {exerciseName && (
              <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                {exerciseName}
              </span>
            )}
          </div>
        </div>

        {/* Campo Manual de Segundos */}
        <div style={{ marginTop: '16px', marginBottom: '14px' }}>
          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: '6px' }}>
            DURAÇÃO MANUAL (SEGUNDOS)
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="number"
              min="5"
              step="5"
              value={secondsInput}
              onChange={(e) => setSecondsInput(e.target.value)}
              className="agon-input"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.4rem',
                fontWeight: 800,
                textAlign: 'center',
                height: '48px',
                padding: '0 12px'
              }}
              autoFocus
            />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
              seg
            </span>
          </div>
        </div>

        {/* Presets Rápidos */}
        <div style={{ marginBottom: '20px' }}>
          <span style={{ display: 'block', fontSize: '0.7rem', color: '#6C7280', fontWeight: 700, marginBottom: '6px', textTransform: 'uppercase' }}>
            Opções Rápidas
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
            {PRESETS.map((p) => {
              const isSelected = parseInt(secondsInput) === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSecondsInput(String(p))}
                  style={{
                    backgroundColor: isSelected ? 'var(--accent-blue)' : '#1A1E29',
                    color: isSelected ? '#FFFFFF' : '#B0B8C8',
                    border: `1px solid ${isSelected ? 'var(--accent-blue)' : 'rgba(255, 255, 255, 0.08)'}`,
                    borderRadius: '8px',
                    padding: '8px 4px',
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.85rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {p}s
                </button>
              );
            })}
          </div>
        </div>

        {/* Botão de Iniciar */}
        <button
          type="button"
          onClick={handleStart}
          className="btn-primary"
          style={{ width: '100%', padding: '13px' }}
        >
          <Play size={16} fill="#FFFFFF" />
          Iniciar Cronômetro
        </button>
      </div>
    </div>
  );
};
