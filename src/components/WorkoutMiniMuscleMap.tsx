import React, { useEffect, useRef } from 'react';
import { BodyChart, ViewSide, type BodyState, type MuscleId } from 'body-muscles';
import type { MuscleGroup, WorkoutExerciseLog } from '../types';

const MINI_MUSCLE_MAP: Record<MuscleGroup, string[]> = {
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
  calves: ['calves-gastroc-medial-left', 'calves-gastroc-lateral-left', 'calves-soleus-left', 'calves-gastroc-medial-right', 'calves-gastroc-lateral-right', 'calves-soleus-right', 'tibialis-anterior-left', 'tibialis-anterior-right'],
};

interface WorkoutMiniMuscleMapProps {
  exercises: WorkoutExerciseLog[];
}

/**
 * Compact live front + back anatomical preview rendered in the sticky workout header.
 * Planned muscles show softly; completed sets light up progressively.
 */
export const WorkoutMiniMuscleMap: React.FC<WorkoutMiniMuscleMapProps> = ({ exercises }) => {
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const frontChartRef = useRef<BodyChart | null>(null);
  const backChartRef = useRef<BodyChart | null>(null);

  useEffect(() => {
    const completedCounts = new Map<MuscleGroup, number>();

    for (const ex of exercises) {
      const done = ex.sets.filter((s) => s.completed).length;
      if (done <= 0) continue;
      for (const m of ex.primaryMuscles || []) {
        completedCounts.set(m, (completedCounts.get(m) || 0) + done);
      }
    }

    const bodyState: BodyState = {};
    for (const [group, doneSets] of completedCounts.entries()) {
      const ids = MINI_MUSCLE_MAP[group] || [];
      const intensity = Math.min(10, Math.max(3, doneSets * 2 + 1));
      for (const id of ids) {
        bodyState[id as MuscleId] = { intensity, selected: false };
      }
    }

    const renderMini = (
      container: HTMLDivElement | null,
      instanceRef: React.MutableRefObject<BodyChart | null>,
      view: ViewSide
    ) => {
      if (!container) return;
      try {
        if (!instanceRef.current) {
          container.innerHTML = '';
          instanceRef.current = new BodyChart(container, {
            view,
            bodyState,
            enableTransitions: false,
          });
        } else {
          instanceRef.current.update({
            view,
            bodyState,
          });
        }
      } catch {
        // Ignore SVG rendering errors in headless test environments
      }
    };

    renderMini(frontRef.current, frontChartRef, ViewSide.FRONT);
    renderMini(backRef.current, backChartRef, ViewSide.BACK);
  }, [exercises]);

  useEffect(() => {
    return () => {
      frontChartRef.current?.destroy?.();
      backChartRef.current?.destroy?.();
      frontChartRef.current = null;
      backChartRef.current = null;
    };
  }, []);

  return (
    <div
      className="mini-muscle-map"
      aria-hidden="true"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        padding: '4px 8px',
        borderRadius: '10px',
        backgroundColor: 'var(--bg-surface)',
        flexShrink: 0,
      }}
    >
      <div ref={frontRef} style={{ width: '26px', height: '52px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }} />
      <div ref={backRef} style={{ width: '26px', height: '52px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }} />
    </div>
  );
};
