import React, { useState, useEffect, useRef } from 'react';
import { BodyChart, ViewSide, type BodyState, type MuscleId } from 'body-muscles';
import type { MuscleGroup, MuscleFatigueVolume } from '../types';
import { useI18n } from '../i18n';

interface MuscleMap2DProps {
  fatigueData: Record<MuscleGroup, MuscleFatigueVolume>;
  period: 'today' | 'week' | 'month';
  onPeriodChange: (p: 'today' | 'week' | 'month') => void;
}

const MUSCLE_LABELS: Record<MuscleGroup, { name: string; region: string }> = {
  chest: { name: 'Peitoral', region: 'Superior' },
  front_delts: { name: 'Deltoide Anterior', region: 'Ombros' },
  side_delts: { name: 'Deltoide Lateral', region: 'Ombros' },
  rear_delts: { name: 'Deltoide Posterior', region: 'Ombros' },
  biceps: { name: 'Bíceps', region: 'Braços' },
  triceps: { name: 'Tríceps', region: 'Braços' },
  forearms: { name: 'Antebraços', region: 'Braços' },
  abs: { name: 'Abdômen', region: 'Core' },
  obliques: { name: 'Oblíquos', region: 'Core' },
  traps: { name: 'Trapézio', region: 'Costas' },
  lats: { name: 'Dorsais', region: 'Costas' },
  lower_back: { name: 'Lombar', region: 'Costas' },
  glutes: { name: 'Glúteos', region: 'Inferior' },
  quads: { name: 'Quadríceps', region: 'Inferior' },
  hamstrings: { name: 'Posterior de Coxa', region: 'Inferior' },
  calves: { name: 'Panturrilhas', region: 'Inferior' }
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

const BODY_MUSCLE_TO_AGON: Record<string, MuscleGroup> = {};
for (const [group, ids] of Object.entries(AGON_TO_BODY_MUSCLES)) {
  for (const id of ids) {
    BODY_MUSCLE_TO_AGON[id] = group as MuscleGroup;
  }
}

export const MuscleMap2D: React.FC<MuscleMap2DProps> = ({ fatigueData }) => {
  const { t, formatRelDate, formatNumber } = useI18n();
  const [activeView, setActiveView] = useState<'anterior' | 'posterior'>('anterior');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup>('chest');

  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<BodyChart | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const bodyState: BodyState = {};
    for (const [groupKey, data] of Object.entries(fatigueData)) {
      const muscleKey = groupKey as MuscleGroup;
      const ids = AGON_TO_BODY_MUSCLES[muscleKey] || [];
      const isSelected = selectedMuscle === muscleKey;
      const intensity = data.totalSets > 0
        ? Math.min(10, Math.max(2, Math.round(data.intensityScore * 10)))
        : 0;

      for (const id of ids) {
        bodyState[id as MuscleId] = {
          intensity,
          selected: isSelected
        };
      }
    }

    const currentView = activeView === 'anterior' ? ViewSide.FRONT : ViewSide.BACK;

    if (!chartInstanceRef.current) {
      chartContainerRef.current.innerHTML = '';
      chartInstanceRef.current = new BodyChart(chartContainerRef.current, {
        view: currentView,
        bodyState,
        enableTransitions: true,
        onMuscleClick: (id) => {
          const agonGroup = BODY_MUSCLE_TO_AGON[id];
          if (agonGroup) {
            setSelectedMuscle(agonGroup);
          }
        }
      });
    } else {
      chartInstanceRef.current.update({
        view: currentView,
        bodyState
      });
    }
  }, [activeView, selectedMuscle, fatigueData]);

  useEffect(() => {
    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, []);

  const selectedData = fatigueData[selectedMuscle];
  const selectedInfo = MUSCLE_LABELS[selectedMuscle];
  const getMuscleLabel = (group: MuscleGroup) => t(`common.muscles.${group}` as const);

  // Ordenar grupos musculares por séries realizadas (maior para menor)
  const sortedMuscles = (Object.entries(fatigueData) as Array<[MuscleGroup, MuscleFatigueVolume]>)
    .sort((a, b) => b[1].totalSets - a[1].totalSets);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Silhueta Interativa Frente / Costas */}
      <div className="surface-block" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="segmented-control" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <button
              type="button"
              onClick={() => setActiveView('anterior')}
              className={`segmented-item ${activeView === 'anterior' ? 'active' : ''}`}
            >
              {t('body.map.anterior')}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('posterior')}
              className={`segmented-item ${activeView === 'posterior' ? 'active' : ''}`}
            >
              {t('body.map.posterior')}
            </button>
          </div>

          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {t('body.map.tapHint')}
          </span>
        </div>

        <div ref={chartContainerRef} className="body-chart-container" />

        {/* Resumo do Músculo Selecionado */}
        {selectedInfo && selectedData && (
          <div style={{
            backgroundColor: 'var(--bg-primary)',
            borderRadius: '14px',
            padding: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px'
          }}>
            <div>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {selectedInfo.region}
              </span>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 800 }}>
                {getMuscleLabel(selectedMuscle)}
              </h4>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {formatRelDate(selectedData.lastTrainedDate)}
              </span>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800, display: 'block' }}>
                {selectedData.totalSets} {selectedData.totalSets === 1 ? t('body.map.setSingular') : t('body.map.setPlural')}
              </span>
              <span className="tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {formatNumber(selectedData.totalVolumeKg)} kg
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Lista de Todos os Grupos Musculares */}
      <section>
        <span className="section-label">{t('body.map.title')}</span>
        <div className="clean-list">
          {sortedMuscles.map(([key, data]) => {
            const isSelected = selectedMuscle === key;
            return (
              <div
                key={key}
                className="clean-list-item"
                onClick={() => {
                  setSelectedMuscle(key);
                  const backGroups: MuscleGroup[] = ['traps', 'lats', 'lower_back', 'rear_delts', 'triceps', 'glutes', 'hamstrings', 'calves'];
                  setActiveView(backGroups.includes(key) ? 'posterior' : 'anterior');
                }}
                style={{
                  cursor: 'pointer',
                  padding: '12px 0',
                  opacity: data.totalSets > 0 ? 1 : 0.55
                }}
              >
                <div>
                  <strong style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.95rem',
                    fontWeight: isSelected ? 800 : 600,
                    color: 'var(--text-primary)',
                    display: 'block'
                  }}>
                    {getMuscleLabel(key)}
                  </strong>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    {formatRelDate(data.lastTrainedDate)}
                  </span>
                </div>

                <div style={{ textAlign: 'right' }} className="tabular-nums">
                  <strong style={{ fontSize: '0.92rem', display: 'block' }}>
                    {data.totalSets} {data.totalSets === 1 ? t('body.map.setSingular') : t('body.map.setPlural')}
                  </strong>
                  {data.totalVolumeKg > 0 && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {formatNumber(data.totalVolumeKg)} kg
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
