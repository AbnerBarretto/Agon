import React, { useState, useEffect, useRef } from 'react';
import { BodyChart, ViewSide, FRONT_MUSCLES, BACK_MUSCLES, type BodyState, type MuscleId } from 'body-muscles';
import type { MuscleGroup, MuscleFatigueVolume } from '../types';
import { Info, Layers, Eye, Zap } from 'lucide-react';

interface MuscleMap2DProps {
  fatigueData: Record<MuscleGroup, MuscleFatigueVolume>;
  period: 'today' | 'week' | 'month';
  onPeriodChange: (p: 'today' | 'week' | 'month') => void;
}

const MUSCLE_LABELS: Record<MuscleGroup, { name: string; region: string }> = {
  chest: { name: 'Peitoral Maior', region: 'Membros Superiores' },
  front_delts: { name: 'Deltoide Anterior', region: 'Ombros' },
  side_delts: { name: 'Deltoide Lateral', region: 'Ombros' },
  rear_delts: { name: 'Deltoide Posterior', region: 'Ombros' },
  biceps: { name: 'Bíceps Braquial', region: 'Braços' },
  triceps: { name: 'Tríceps', region: 'Braços' },
  forearms: { name: 'Antebraços', region: 'Braços' },
  abs: { name: 'Abdômen (Reto Abdominal)', region: 'Core' },
  obliques: { name: 'Oblíquos', region: 'Core' },
  traps: { name: 'Trapézio', region: 'Costas / Ombros' },
  lats: { name: 'Dorsais (Costas)', region: 'Costas' },
  lower_back: { name: 'Lombar', region: 'Costas' },
  glutes: { name: 'Glúteos', region: 'Membros Inferiores' },
  quads: { name: 'Quadríceps', region: 'Membros Inferiores' },
  hamstrings: { name: 'Isquiotibiais (Posterior)', region: 'Membros Inferiores' },
  calves: { name: 'Panturrilhas', region: 'Membros Inferiores' }
};

// Mapeamento de 16 grupos musculares do Agon para os IDs de SVG da biblioteca body-muscles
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

// Mapeamento reverso para identificar o músculo clicado no SVG
const BODY_MUSCLE_TO_AGON: Record<string, MuscleGroup> = {};
for (const [group, ids] of Object.entries(AGON_TO_BODY_MUSCLES)) {
  for (const id of ids) {
    BODY_MUSCLE_TO_AGON[id] = group as MuscleGroup;
  }
}

// Definição de membros anatômicos baseados nos músculos isolados do modelo corporal em SVG
export interface AnatomicalMember {
  id: string;
  name: string;
  muscleGroups: MuscleGroup[];
  view: 'anterior' | 'posterior';
  region: string;
  imageSrc?: string;
}

export const ANATOMICAL_MEMBERS: AnatomicalMember[] = [
  {
    id: 'chest',
    name: 'Peitoral',
    muscleGroups: ['chest'],
    view: 'anterior',
    region: 'Membros Superiores'
  },
  {
    id: 'front_delts',
    name: 'Deltoide Anterior',
    muscleGroups: ['front_delts'],
    view: 'anterior',
    region: 'Ombros'
  },
  {
    id: 'side_delts',
    name: 'Deltoide Lateral',
    muscleGroups: ['side_delts'],
    view: 'anterior',
    region: 'Ombros'
  },
  {
    id: 'biceps',
    name: 'Bíceps Braquial',
    muscleGroups: ['biceps'],
    view: 'anterior',
    region: 'Braços'
  },
  {
    id: 'forearms',
    name: 'Antebraços',
    muscleGroups: ['forearms'],
    view: 'anterior',
    region: 'Braços'
  },
  {
    id: 'abs',
    name: 'Abdômen',
    muscleGroups: ['abs'],
    view: 'anterior',
    region: 'Core'
  },
  {
    id: 'obliques',
    name: 'Oblíquos',
    muscleGroups: ['obliques'],
    view: 'anterior',
    region: 'Core'
  },
  {
    id: 'quads',
    name: 'Quadríceps',
    muscleGroups: ['quads'],
    view: 'anterior',
    region: 'Membros Inferiores'
  },
  {
    id: 'traps',
    name: 'Trapézio',
    muscleGroups: ['traps'],
    view: 'posterior',
    region: 'Costas / Ombros'
  },
  {
    id: 'rear_delts',
    name: 'Deltoide Posterior',
    muscleGroups: ['rear_delts'],
    view: 'posterior',
    region: 'Ombros'
  },
  {
    id: 'lats',
    name: 'Dorsais (Costas)',
    muscleGroups: ['lats'],
    view: 'posterior',
    region: 'Costas'
  },
  {
    id: 'triceps',
    name: 'Tríceps Braquial',
    muscleGroups: ['triceps'],
    view: 'posterior',
    region: 'Braços'
  },
  {
    id: 'lower_back',
    name: 'Lombar',
    muscleGroups: ['lower_back'],
    view: 'posterior',
    region: 'Costas'
  },
  {
    id: 'glutes',
    name: 'Glúteos',
    muscleGroups: ['glutes'],
    view: 'posterior',
    region: 'Membros Inferiores'
  },
  {
    id: 'hamstrings',
    name: 'Isquiotibiais',
    muscleGroups: ['hamstrings'],
    view: 'posterior',
    region: 'Membros Inferiores'
  },
  {
    id: 'calves',
    name: 'Panturrilhas',
    muscleGroups: ['calves'],
    view: 'posterior',
    region: 'Membros Inferiores'
  }
];

export interface IsolatedMuscleSVGProps {
  muscleGroups: MuscleGroup[];
  view: 'anterior' | 'posterior';
  isTrained?: boolean;
  intensityScore?: number;
  isSelected?: boolean;
  color?: string;
  width?: number | string;
  height?: number | string;
  style?: React.CSSProperties;
}

// Componente SVG que renderiza o músculo isolado do corpo inteiro vetorial
export const IsolatedMuscleSVG: React.FC<IsolatedMuscleSVGProps> = ({
  muscleGroups,
  view,
  isTrained = false,
  intensityScore = 0,
  isSelected = false,
  color,
  width = 'auto',
  height = '100%',
  style
}) => {
  const muscles = view === 'anterior' ? FRONT_MUSCLES : BACK_MUSCLES;
  const viewBox = view === 'anterior' ? '0 0 35 93' : '37 0 35 93';

  const targetIds = React.useMemo(() => {
    const set = new Set<string>();
    for (const group of muscleGroups) {
      const ids = AGON_TO_BODY_MUSCLES[group] || [];
      for (const id of ids) {
        set.add(id);
      }
    }
    return set;
  }, [muscleGroups]);

  const highlightFill = React.useMemo(() => {
    if (color) return color;
    if (isTrained) {
      if (intensityScore > 0.6) return '#EF4444'; // Intenso
      if (intensityScore > 0.3) return '#F59E0B'; // Médio
      return '#10B981'; // Leve
    }
    if (isSelected) return '#3B82F6';
    return '#4F86F7'; // Azul elétrico padrão
  }, [color, isTrained, intensityScore, isSelected]);

  return (
    <svg
      viewBox={viewBox}
      style={{
        width,
        height,
        display: 'block',
        overflow: 'visible',
        filter: isTrained
          ? `drop-shadow(0 0 5px ${highlightFill}80)`
          : isSelected
          ? 'drop-shadow(0 0 5px rgba(79, 134, 247, 0.75))'
          : 'none',
        transition: 'all 0.2s ease',
        ...style
      }}
      aria-hidden="true"
    >
      {/* Silhueta Completa do Corpo Inteiro (Anatomia do Modelo) */}
      <g opacity="0.18">
        {muscles.map((m) => (
          <path
            key={`bg-${m.id}`}
            d={m.path}
            fill="#CBD5E1"
            stroke="rgba(255, 255, 255, 0.05)"
            strokeWidth="0.1"
          />
        ))}
      </g>

      {/* Músculos Isolados com Destaque Nítido e Cores Vibrantes */}
      <g>
        {muscles.map((m) => {
          if (!targetIds.has(m.id)) return null;
          return (
            <path
              key={`target-${m.id}`}
              d={m.path}
              fill={highlightFill}
              stroke="#FFFFFF"
              strokeWidth="0.22"
              strokeOpacity="0.45"
            />
          );
        })}
      </g>
    </svg>
  );
};

export const MuscleMap2D: React.FC<MuscleMap2DProps> = ({ fatigueData, period, onPeriodChange }) => {
  const [displayMode, setDisplayMode] = useState<'svg' | 'cards'>('svg');
  const [activeView, setActiveView] = useState<'anterior' | 'posterior'>('anterior');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | null>('chest');

  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<BodyChart | null>(null);

  // Inicializa ou atualiza o BodyChart SVG interativo
  useEffect(() => {
    if (displayMode !== 'svg') return;
    if (!chartContainerRef.current) return;

    // Constrói o estado corporal baseado no volume do período
    const bodyState: BodyState = {};
    for (const [groupKey, data] of Object.entries(fatigueData)) {
      const muscleKey = groupKey as MuscleGroup;
      const ids = AGON_TO_BODY_MUSCLES[muscleKey] || [];
      const isSelected = selectedMuscle === muscleKey;
      const intensity = data.totalSets > 0
        ? Math.min(10, Math.max(1, Math.round(data.intensityScore * 10)))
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
      // Limpa container antes de inicializar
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

    return () => {
      // Cleanup ao desmontar ou trocar de modo
      if (displayMode !== 'svg' && chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [displayMode, activeView, selectedMuscle, fatigueData]);

  // Se trocar de modo, recria a instância quando voltar ao SVG
  useEffect(() => {
    if (displayMode !== 'svg' && chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }
  }, [displayMode]);

  const selectedData = selectedMuscle ? fatigueData[selectedMuscle] : null;
  const selectedInfo = selectedMuscle ? MUSCLE_LABELS[selectedMuscle] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* 1. Barra de Controles: Alternador de Modo (SVG x Ilustrações) e Período */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          {/* Seletor de Modo */}
          <div style={{ display: 'flex', backgroundColor: '#14161D', padding: '3px', borderRadius: '10px', border: '1px solid var(--border-subtle)' }}>
            <button
              onClick={() => setDisplayMode('svg')}
              style={{
                backgroundColor: displayMode === 'svg' ? 'var(--accent-blue)' : 'transparent',
                color: displayMode === 'svg' ? '#FFFFFF' : 'var(--text-secondary)',
                border: 'none',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'var(--font-display)',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <Eye size={13} />
              Corpo Inteiro (SVG)
            </button>
            <button
              onClick={() => setDisplayMode('cards')}
              style={{
                backgroundColor: displayMode === 'cards' ? 'var(--accent-blue)' : 'transparent',
                color: displayMode === 'cards' ? '#FFFFFF' : 'var(--text-secondary)',
                border: 'none',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'var(--font-display)',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <Layers size={13} />
              Músculos Isolados
            </button>
          </div>

          {/* Filtro de Período */}
          <div style={{ display: 'flex', backgroundColor: '#14161D', padding: '3px', borderRadius: '10px', border: '1px solid var(--border-subtle)' }}>
            {(['today', 'week', 'month'] as const).map((p) => (
              <button
                key={p}
                onClick={() => onPeriodChange(p)}
                style={{
                  backgroundColor: period === p ? '#232733' : 'transparent',
                  color: period === p ? '#FFFFFF' : 'var(--text-secondary)',
                  border: period === p ? '1px solid var(--border-medium)' : 'none',
                  borderRadius: '8px',
                  padding: '5px 10px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-display)',
                  transition: 'all 0.15s ease'
                }}
              >
                {p === 'today' ? 'Hoje' : p === 'week' ? 'Semana' : 'Mês'}
              </button>
            ))}
          </div>
        </div>

        {/* Alternador Frente / Costas (no modo SVG) */}
        {displayMode === 'svg' && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Vista:</span>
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
            </div>

            {/* Legenda de Cores de Intensidade */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '2px', backgroundColor: '#94a3b8' }} />
                <span>Descanso</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '2px', backgroundColor: '#facc15' }} />
                <span>Leve</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '2px', backgroundColor: '#ef4444' }} />
                <span>Intenso</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Conteúdo Visual */}
      {displayMode === 'svg' ? (
        /* Modo 1: SVG Anatômico Interativo com 70+ Regiões (Estilo wger / Body-Muscles) */
        <div 
          style={{ 
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center', 
            justifyContent: 'center', 
            padding: '16px 4px', 
            minHeight: '380px',
            position: 'relative'
          }}
        >
          <div ref={chartContainerRef} className="body-chart-container" />
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '8px' }}>
            <Zap size={12} color="var(--accent-blue)" />
            <span>Toque em qualquer músculo da silhueta para ver as estatísticas.</span>
          </div>
        </div>
      ) : (
        /* Modo 2: Músculos Isolados do Corpo Inteiro em SVG */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
          {ANATOMICAL_MEMBERS.map((member) => {
            // Volume e séries consolidados para este membro
            const totalSets = member.muscleGroups.reduce((acc, m) => acc + (fatigueData[m]?.totalSets || 0), 0);
            const totalVolume = member.muscleGroups.reduce((acc, m) => acc + (fatigueData[m]?.totalVolumeKg || 0), 0);
            const isTrained = totalSets > 0;
            const isSelected = member.muscleGroups.includes(selectedMuscle || 'chest');
            const intensityScore = member.muscleGroups.reduce((max, m) => Math.max(max, fatigueData[m]?.intensityScore || 0), 0);

            return (
              <div
                key={member.id}
                onClick={() => setSelectedMuscle(member.muscleGroups[0])}
                style={{
                  backgroundColor: isSelected ? '#1A2130' : '#101217',
                  border: `1px solid ${isSelected ? 'var(--accent-blue)' : 'var(--border-subtle)'}`,
                  borderRadius: '14px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                {/* Badge de Status */}
                <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {member.view === 'anterior' ? 'Frente' : 'Costas'}
                  </span>
                  {isTrained ? (
                    <span className="badge badge-lime" style={{ fontSize: '0.65rem', padding: '2px 6px' }}>
                      {totalSets} séries
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.65rem', color: '#6C7280', backgroundColor: '#1A1D24', padding: '2px 6px', borderRadius: '4px' }}>
                      Descansado
                    </span>
                  )}
                </div>

                {/* Ilustração Anatômica Vetorial em SVG Isolada do Corpo Inteiro */}
                <div style={{ height: '140px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <IsolatedMuscleSVG
                    muscleGroups={member.muscleGroups}
                    view={member.view}
                    isTrained={isTrained}
                    intensityScore={intensityScore}
                    isSelected={isSelected}
                    height="135px"
                  />
                </div>

                {/* Título e Volume */}
                <div style={{ textAlign: 'center', width: '100%' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.82rem', fontWeight: 800, color: '#FFFFFF', display: 'block' }}>
                    {member.name}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: isTrained ? 'var(--accent-blue)' : 'var(--text-muted)', fontWeight: 700, marginTop: '2px', display: 'block' }}>
                    {isTrained ? `${totalVolume.toLocaleString('pt-BR')} kg` : '0 kg no período'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Detalhes do Músculo Selecionado (Sem cards internos, apenas letras e números) */}
      {selectedInfo && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '14px 4px', borderTop: '1px solid rgba(255, 255, 255, 0.07)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>
                {selectedInfo.region}
              </span>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
                {selectedInfo.name}
              </h3>
            </div>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-blue)' }}>
              {selectedData?.totalSets ? `${selectedData.totalSets} séries completas` : '0 séries'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '28px', marginTop: '2px' }}>
            <div>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.72rem', display: 'block', fontWeight: 600 }}>
                Volume Levantado
              </span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, color: '#FFFFFF', marginTop: '2px', display: 'block' }}>
                {selectedData?.totalVolumeKg ? `${selectedData.totalVolumeKg.toLocaleString('pt-BR')} kg` : '0 kg'}
              </span>
            </div>

            <div>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.72rem', display: 'block', fontWeight: 600 }}>
                Último Treino
              </span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: '#FFFFFF', marginTop: '2px', display: 'block' }}>
                {selectedData?.lastTrainedDate ? selectedData.lastTrainedDate.split('-').reverse().join('/') : 'Sem registro'}
              </span>
            </div>
          </div>

          {/* Barra de Intensidade / Fadiga */}
          {selectedData && selectedData.totalSets > 0 && (
            <div style={{ marginTop: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                <span>Nível de Estímulo / Fadiga:</span>
                <span style={{ fontWeight: 700, color: selectedData.intensityScore > 0.6 ? '#FF334B' : 'var(--accent-lime)' }}>
                  {Math.round(selectedData.intensityScore * 100)}%
                </span>
              </div>
              <div style={{ width: '100%', height: '5px', backgroundColor: '#1C1F28', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(100, Math.round(selectedData.intensityScore * 100))}%`,
                    height: '100%',
                    backgroundColor: selectedData.intensityScore > 0.6 ? '#FF334B' : selectedData.intensityScore > 0.3 ? '#FFB800' : 'var(--accent-lime)',
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            <Info size={12} />
            <span>Volume calculado a partir dos treinos finalizados em: {period === 'today' ? 'Hoje' : period === 'week' ? 'Esta Semana' : 'Mês'}.</span>
          </div>
        </div>
      )}
    </div>
  );
};
