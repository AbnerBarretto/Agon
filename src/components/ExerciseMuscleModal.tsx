import React, { useState, useEffect, useRef } from 'react';
import { BodyChart, ViewSide, type BodyState, type MuscleId } from 'body-muscles';
import type { ExerciseDefinition, MuscleGroup } from '../types';
import { X, Flame, Zap } from 'lucide-react';

interface ExerciseMuscleModalProps {
  exercise: ExerciseDefinition;
  onClose: () => void;
  onSelect?: (ex: ExerciseDefinition) => void;
}

const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Peitoral',
  front_delts: 'Deltoide Anterior',
  side_delts: 'Deltoide Lateral',
  rear_delts: 'Deltoide Posterior',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearms: 'Antebraços',
  abs: 'Abdômen',
  obliques: 'Oblíquos',
  traps: 'Trapézio',
  lats: 'Dorsais (Costas)',
  lower_back: 'Lombar',
  glutes: 'Glúteos',
  quads: 'Quadríceps',
  hamstrings: 'Posterior de Coxa',
  calves: 'Panturrilhas'
};

const AGON_TO_BODY_MUSCLES: Record<MuscleGroup, string[]> = {
  chest: ['chest-upper-left', 'chest-upper-right', 'chest-lower-left', 'chest-lower-right'],
  front_delts: ['shoulder-front-left', 'shoulder-front-right'],
  side_delts: ['shoulder-side-left', 'shoulder-side-right'],
  rear_delts: ['deltoid-rear-left', 'deltoid-rear-right'],
  biceps: ['biceps-left', 'biceps-right'],
  triceps: ['triceps-long-left', 'triceps-lateral-left', 'triceps-long-right', 'triceps-lateral-right'],
  forearms: ['forearm-left', 'forearm-right', 'forearm-flexors-left', 'forearm-extensors-left', 'forearm-flexors-right', 'forearm-extensors-right'],
  abs: ['abs-upper-left', 'abs-upper-right', 'abs-lower-left', 'abs-lower-right'],
  obliques: ['serratus-anterior-left', 'serratus-anterior-right', 'obliques-left', 'obliques-right'],
  traps: ['traps-upper-left', 'traps-mid-left', 'traps-lower-left', 'traps-upper-right', 'traps-mid-right', 'traps-lower-right'],
  lats: ['lats-upper-left', 'lats-mid-left', 'lats-lower-left', 'lats-upper-right', 'lats-mid-right', 'lats-lower-right'],
  lower_back: ['lower-back-erectors-left', 'lower-back-ql-left', 'lower-back-erectors-right', 'lower-back-ql-right', 'spine'],
  glutes: ['gluteus-medius-left', 'gluteus-maximus-left', 'gluteus-medius-right', 'gluteus-maximus-right'],
  quads: ['quads-left', 'quads-right', 'hip-flexor-left', 'hip-flexor-right'],
  hamstrings: ['hamstrings-medial-left', 'hamstrings-lateral-left', 'hamstrings-medial-right', 'hamstrings-lateral-right'],
  calves: ['calves-gastroc-medial-left', 'calves-gastroc-lateral-left', 'calves-soleus-left', 'calves-gastroc-medial-right', 'calves-gastroc-lateral-right', 'calves-soleus-right', 'tibialis-anterior-left', 'tibialis-anterior-right']
};

const POSTERIOR_MUSCLES: MuscleGroup[] = [
  'rear_delts', 'traps', 'lats', 'lower_back', 'glutes', 'hamstrings', 'triceps'
];

export const ExerciseMuscleModal: React.FC<ExerciseMuscleModalProps> = ({
  exercise,
  onClose,
  onSelect
}) => {
  // Decide se a visão inicial deve ser posterior ou anterior
  const initialViewPosterior = exercise.primaryMuscles.some(m => POSTERIOR_MUSCLES.includes(m));
  const [activeView, setActiveView] = useState<'anterior' | 'posterior'>(
    initialViewPosterior ? 'posterior' : 'anterior'
  );
  const [selectedMuscleName, setSelectedMuscleName] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<BodyChart | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Constrói o estado corporal para este exercício
    const bodyState: BodyState = {};

    // 1. Músculos Primários -> Intensidade 10 (Vermelho Vivo)
    for (const group of exercise.primaryMuscles) {
      const ids = AGON_TO_BODY_MUSCLES[group] || [];
      for (const id of ids) {
        bodyState[id as MuscleId] = {
          intensity: 10,
          selected: true
        };
      }
    }

    // 2. Músculos Secundários -> Intensidade 5 (Laranja/Âmbar)
    if (exercise.secondaryMuscles) {
      for (const group of exercise.secondaryMuscles) {
        const ids = AGON_TO_BODY_MUSCLES[group] || [];
        for (const id of ids) {
          if (!bodyState[id as MuscleId] || bodyState[id as MuscleId]?.intensity === 0) {
            bodyState[id as MuscleId] = {
              intensity: 5,
              selected: false
            };
          }
        }
      }
    }

    const currentView = activeView === 'anterior' ? ViewSide.FRONT : ViewSide.BACK;

    if (!chartRef.current) {
      containerRef.current.innerHTML = '';
      chartRef.current = new BodyChart(containerRef.current, {
        view: currentView,
        bodyState,
        enableTransitions: true,
        onMuscleClick: (_id, name) => {
          setSelectedMuscleName(name);
        }
      });
    } else {
      chartRef.current.update({
        view: currentView,
        bodyState
      });
    }

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [exercise, activeView]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '420px', padding: '20px' }}
      >
        {/* Header do Modal */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <span className="badge badge-blue" style={{ fontSize: '0.68rem', textTransform: 'uppercase' }}>
                {exercise.category}
              </span>
              {exercise.equipment && (
                <span className="badge" style={{ backgroundColor: '#232733', color: '#B0B8C8', fontSize: '0.68rem' }}>
                  {exercise.equipment}
                </span>
              )}
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.18rem', fontWeight: 800, color: '#FFFFFF' }}>
              {exercise.name}
            </h3>
          </div>

          <button
            onClick={onClose}
            style={{
              background: '#1A1D24',
              border: '1px solid var(--border-medium)',
              color: 'var(--text-secondary)',
              borderRadius: '8px',
              padding: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Alternador Frente / Costas */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div style={{ display: 'flex', backgroundColor: '#14161D', padding: '3px', borderRadius: '10px', border: '1px solid var(--border-subtle)' }}>
            <button
              onClick={() => setActiveView('anterior')}
              style={{
                backgroundColor: activeView === 'anterior' ? '#232733' : 'transparent',
                color: activeView === 'anterior' ? '#FFFFFF' : 'var(--text-secondary)',
                border: activeView === 'anterior' ? '1px solid var(--border-medium)' : 'none',
                borderRadius: '8px',
                padding: '5px 14px',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'var(--font-display)'
              }}
            >
              Frente
            </button>
            <button
              onClick={() => setActiveView('posterior')}
              style={{
                backgroundColor: activeView === 'posterior' ? '#232733' : 'transparent',
                color: activeView === 'posterior' ? '#FFFFFF' : 'var(--text-secondary)',
                border: activeView === 'posterior' ? '1px solid var(--border-medium)' : 'none',
                borderRadius: '8px',
                padding: '5px 14px',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'var(--font-display)'
              }}
            >
              Costas
            </button>
          </div>

          {/* Legenda */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.7rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#FF334B' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '2px', backgroundColor: '#ef4444' }} />
              <span style={{ fontWeight: 700 }}>Primário</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#FFB800' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '2px', backgroundColor: '#f97316' }} />
              <span style={{ fontWeight: 700 }}>Secundário</span>
            </div>
          </div>
        </div>

        {/* Modelo Anatômico SVG (BodyChart) */}
        <div 
          style={{
            backgroundColor: '#101217',
            border: '1px solid var(--border-subtle)',
            borderRadius: '14px',
            padding: '16px 8px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '340px',
            position: 'relative'
          }}
        >
          <div ref={containerRef} className="body-chart-container" style={{ minHeight: '320px' }} />

          {selectedMuscleName && (
            <div style={{
              position: 'absolute',
              bottom: '10px',
              backgroundColor: 'rgba(20, 22, 29, 0.95)',
              border: '1px solid var(--border-medium)',
              borderRadius: '8px',
              padding: '4px 10px',
              fontSize: '0.75rem',
              color: '#FFFFFF',
              fontWeight: 700
            }}>
              {selectedMuscleName}
            </div>
          )}
        </div>

        {/* Lista de Músculos Ativados */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '14px' }}>
          {/* Músculos Primários */}
          <div style={{ backgroundColor: '#101217', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Flame size={14} color="#FF334B" />
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Foco Primário (Alvo Principal)
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {exercise.primaryMuscles.map((m) => (
                <span key={m} className="badge" style={{ backgroundColor: 'rgba(255, 51, 75, 0.15)', color: '#FF6B7D', border: '1px solid rgba(255, 51, 75, 0.3)', fontSize: '0.75rem', fontWeight: 700 }}>
                  {MUSCLE_LABELS[m] || m}
                </span>
              ))}
            </div>
          </div>

          {/* Músculos Secundários */}
          {exercise.secondaryMuscles && exercise.secondaryMuscles.length > 0 && (
            <div style={{ backgroundColor: '#101217', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <Zap size={14} color="#FFB800" />
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Foco Secundário (Sinergistas)
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {exercise.secondaryMuscles.map((m) => (
                  <span key={m} className="badge" style={{ backgroundColor: 'rgba(255, 184, 0, 0.12)', color: '#FFC833', border: '1px solid rgba(255, 184, 0, 0.25)', fontSize: '0.75rem', fontWeight: 700 }}>
                    {MUSCLE_LABELS[m] || m}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Botão de Ação (se tiver onSelect ou Fechar) */}
        <div style={{ marginTop: '16px', display: 'flex', gap: '10px' }}>
          {onSelect ? (
            <button
              onClick={() => onSelect(exercise)}
              className="btn-primary"
              style={{ padding: '12px' }}
            >
              Adicionar à Rotina
            </button>
          ) : (
            <button
              onClick={onClose}
              className="btn-primary"
              style={{ padding: '12px', backgroundColor: '#232733', color: '#FFFFFF' }}
            >
              Fechar Visualização
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
