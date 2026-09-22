import React, { useState } from 'react';
import { AgonStorageService } from '../services/storage';
import { MuscleMap2D } from '../components/MuscleMap2D';
import type { MuscleGroup } from '../types';
import { Activity, Dumbbell, Zap } from 'lucide-react';

const MUSCLE_PORTUGUESE_NAMES: Record<MuscleGroup, string> = {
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
  lats: 'Dorsais',
  lower_back: 'Lombar',
  glutes: 'Glúteos',
  quads: 'Quadríceps',
  hamstrings: 'Posterior Coxa',
  calves: 'Panturrilhas'
};

export const MuscleMapTab: React.FC = () => {
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('week');
  const fatigueData = AgonStorageService.getMuscleFatigueMap(period);

  const muscleEntries = Object.entries(fatigueData) as [MuscleGroup, (typeof fatigueData)[MuscleGroup]][];
  const trainedMuscles = muscleEntries.filter(([_, data]) => data.totalSets > 0);
  const totalVolumeInPeriod = trainedMuscles.reduce((sum, [_, d]) => sum + d.totalVolumeKg, 0);

  // Músculo mais trabalhado
  const topMuscle = trainedMuscles.length > 0 
    ? [...trainedMuscles].sort((a, b) => b[1].totalVolumeKg - a[1].totalVolumeKg)[0]
    : null;

  return (
    <div className="muscle-map-tab-container">
      {/* 1. Header de Métricas Rápidas */}
      <section className="muscle-stats-header">
        <div className="muscle-kpi-card">
          <div className="muscle-kpi-icon">
            <Activity size={20} color="var(--accent-blue)" />
          </div>
          <div>
            <span className="muscle-kpi-label">Músculos Ativados</span>
            <div className="muscle-kpi-value">
              {trainedMuscles.length} <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 400 }}>de 16</span>
            </div>
          </div>
        </div>

        <div className="muscle-kpi-card">
          <div className="muscle-kpi-icon">
            <Dumbbell size={20} color="var(--accent-blue)" />
          </div>
          <div>
            <span className="muscle-kpi-label">Volume Total ({period === 'today' ? 'Hoje' : period === 'week' ? 'Semana' : 'Mês'})</span>
            <div className="muscle-kpi-value" style={{ color: 'var(--accent-blue)' }}>
              {totalVolumeInPeriod.toLocaleString('pt-BR')} kg
            </div>
          </div>
        </div>

        <div className="muscle-kpi-card desktop-kpi-card">
          <div className="muscle-kpi-icon">
            <Zap size={20} color="var(--accent-lime)" />
          </div>
          <div>
            <span className="muscle-kpi-label">Maior Foco</span>
            <div className="muscle-kpi-value" style={{ color: '#FFFFFF', fontSize: '1.1rem' }}>
              {topMuscle ? MUSCLE_PORTUGUESE_NAMES[topMuscle[0]] : 'Nenhum'}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Layout Dividido no Desktop (Modelo 2D na Esquerda + Lista Analítica na Direita) */}
      <div className="muscle-map-split-view">
        {/* Lado Esquerdo: Silhueta 2D Interativa */}
        <div className="muscle-map-model-panel">
          <MuscleMap2D
            fatigueData={fatigueData}
            period={period}
            onPeriodChange={setPeriod}
          />
        </div>

        {/* Lado Direito: Lista de Grupos Musculares & Volume (Desktop View) */}
        <div className="muscle-map-list-panel desktop-only-panel">
          <div className="muscle-list-header">
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
              Detalhamento de Carga Muscular
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              {trainedMuscles.length} grupos com estímulo registrado
            </span>
          </div>

          <div className="muscle-groups-grid">
            {muscleEntries.map(([groupKey, data]) => {
              const name = MUSCLE_PORTUGUESE_NAMES[groupKey];
              const pct = totalVolumeInPeriod > 0 
                ? Math.min(100, Math.round((data.totalVolumeKg / totalVolumeInPeriod) * 100))
                : 0;

              return (
                <div key={groupKey} className={`muscle-breakdown-row ${data.totalSets > 0 ? 'active' : ''}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.85rem', fontWeight: 700, color: data.totalSets > 0 ? '#FFFFFF' : 'var(--text-secondary)' }}>
                      {name}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: data.totalSets > 0 ? 'var(--accent-blue)' : 'var(--text-muted)', fontWeight: 700 }}>
                      {data.totalVolumeKg.toLocaleString('pt-BR')} kg ({data.totalSets} séries)
                    </span>
                  </div>

                  <div className="muscle-bar-track">
                    <div 
                      className="muscle-bar-fill" 
                      style={{ 
                        width: `${pct}%`,
                        backgroundColor: data.intensityScore >= 4 ? 'var(--accent-crimson)' : data.intensityScore >= 2 ? 'var(--accent-gold)' : 'var(--accent-blue)'
                      }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
