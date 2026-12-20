import React, { useState, useEffect, useRef } from 'react';
import { BodyChart, ViewSide, type BodyState, type MuscleId } from 'body-muscles';
import type { ExerciseDefinition, MuscleGroup } from '../types';
import { X } from 'lucide-react';
import { useHistoryLayer } from '../utils/historyStack';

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
  useHistoryLayer(true, onClose, 'exercise-muscle-modal');

  const initialViewPosterior = exercise.primaryMuscles.some(m => POSTERIOR_MUSCLES.includes(m));
  const [activeView, setActiveView] = useState<'anterior' | 'posterior'>(
    initialViewPosterior ? 'posterior' : 'anterior'
  );
  const [selectedMuscleName, setSelectedMuscleName] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<BodyChart | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const bodyState: BodyState = {};

    for (const group of exercise.primaryMuscles) {
      const ids = AGON_TO_BODY_MUSCLES[group] || [];
      for (const id of ids) {
        bodyState[id as MuscleId] = {
          intensity: 10,
          selected: true
        };
      }
    }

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
        style={{ maxWidth: '420px', padding: '24px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <span className="badge">{exercise.category}</span>
              {exercise.equipment && (
                <span className="badge">{exercise.equipment}</span>
              )}
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              {exercise.name}
            </h3>
          </div>

          <button onClick={onClose} className="icon-btn" style={{ width: '34px', height: '34px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Alternador Frente / Costas */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div className="segmented-control">
            <button
              type="button"
              onClick={() => setActiveView('anterior')}
              className={`segmented-item ${activeView === 'anterior' ? 'active' : ''}`}
            >
              Frente
            </button>
            <button
              type="button"
              onClick={() => setActiveView('posterior')}
              className={`segmented-item ${activeView === 'posterior' ? 'active' : ''}`}
            >
              Costas
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#ef4444' }} />
              <span>Principal</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#f97316' }} />
              <span>Secundário</span>
            </div>
          </div>
        </div>

        {/* Silhueta Anatômica */}
        <div 
          className="surface-block"
          style={{
            padding: '16px 8px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '320px',
            position: 'relative',
            marginBottom: '16px'
          }}
        >
          <div ref={containerRef} className="body-chart-container" style={{ minHeight: '300px' }} />

          {selectedMuscleName && (
            <div className="badge badge-active" style={{ position: 'absolute', bottom: '12px' }}>
              {selectedMuscleName}
            </div>
          )}
        </div>

        {/* Músculos Envolvidos */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: onSelect ? '18px' : '0' }}>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Foco principal
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {exercise.primaryMuscles.map(m => (
                <span key={m} className="badge badge-active">
                  {MUSCLE_LABELS[m] || m}
                </span>
              ))}
            </div>
          </div>

          {exercise.secondaryMuscles && exercise.secondaryMuscles.length > 0 && (
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Sinergistas (secundários)
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {exercise.secondaryMuscles.map(m => (
                  <span key={m} className="badge">
                    {MUSCLE_LABELS[m] || m}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {onSelect && (
          <button
            type="button"
            onClick={() => {
              onSelect(exercise);
              onClose();
            }}
            className="btn-primary"
          >
            Adicionar este exercício
          </button>
        )}
      </div>
    </div>
  );
};
