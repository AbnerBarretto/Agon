import React, { useState } from 'react';
import { AgonStorageService } from '../services/storage';
import { MuscleMap2D } from '../components/MuscleMap2D';
import { Activity } from 'lucide-react';

export const MuscleMapTab: React.FC = () => {
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('week');
  const fatigueData = AgonStorageService.getMuscleFatigueMap(period);

  const muscleEntries = Object.entries(fatigueData);
  const trainedMuscles = muscleEntries.filter(([_, data]) => data.totalSets > 0);
  const totalVolumeInPeriod = trainedMuscles.reduce((sum, [_, d]) => sum + d.totalVolumeKg, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 1. Cabeçalho de Ativação Anatômica Estilo GymTrack */}
      <div className="workout-routine-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#232733', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Activity size={18} color="var(--accent-blue)" />
          </div>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 800, color: '#FFFFFF' }}>
              Mapa Muscular 2D
            </h2>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Membros ativados e volume anatômico
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div style={{ backgroundColor: '#101217', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'block', fontWeight: 600 }}>
              Músculos Ativados
            </span>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, color: '#FFFFFF', marginTop: '2px', display: 'block' }}>
              {trainedMuscles.length} de 16
            </span>
          </div>

          <div style={{ backgroundColor: '#101217', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'block', fontWeight: 600 }}>
              Carga do Período
            </span>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-blue)', marginTop: '2px', display: 'block' }}>
              {totalVolumeInPeriod.toLocaleString('pt-BR')} kg
            </span>
          </div>
        </div>
      </div>

      {/* 2. Componente Interativo da Silhueta 2D */}
      <MuscleMap2D
        fatigueData={fatigueData}
        period={period}
        onPeriodChange={setPeriod}
      />
    </div>
  );
};
