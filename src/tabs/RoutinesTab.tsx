import React, { useState } from 'react';
import type { Routine, RoutineDay, ExerciseDefinition, MuscleGroup } from '../types';
import { AgonStorageService } from '../services/storage';
import { PRELOADED_ROUTINE_TEMPLATES } from '../data/exerciseCatalog';
import { RoutineEditorPage } from '../components/RoutineEditorPage';
import { ExerciseIcon } from '../components/ExerciseIcon';
import { ExerciseMuscleModal } from '../components/ExerciseMuscleModal';
import { AgonConfirmModal, type AgonModalState } from '../components/AgonConfirmModal';
import { CardioIcon } from '../components/CardioIcon';
import { 
  Plus, 
  Play, 
  Edit3, 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  Download, 
  Clock
} from 'lucide-react';

interface RoutinesTabProps {
  onRoutineUpdated: () => void;
  onStartRoutineDay?: (routine: Routine, day?: RoutineDay) => void;
}

const MUSCLE_NAMES: Record<MuscleGroup, string> = {
  chest: 'Peitoral Maior',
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
  hamstrings: 'Posterior de Coxa',
  calves: 'Panturrilhas'
};

export const RoutinesTab: React.FC<RoutinesTabProps> = ({ 
  onRoutineUpdated,
  onStartRoutineDay 
}) => {
  const [routines, setRoutines] = useState<Routine[]>(() => AgonStorageService.getRoutines());
  const allExercises = AgonStorageService.getAllExercises();

  // Modo de visualização: 'list' ou 'editor' (Página completa em vez de pop-up)
  const [viewMode, setViewMode] = useState<'list' | 'editor'>('list');
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);

  // Expansão de rotinas individuais (iniciam colapsadas como na referência visual)
  const [expandedRoutineIds, setExpandedRoutineIds] = useState<Record<string, boolean>>({});

  // Modal para inspecionar anatomia 2D do exercício
  const [inspectingExercise, setInspectingExercise] = useState<ExerciseDefinition | null>(null);

  // Modal de importação de templates
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Modal customizado para avisos e confirmações elegantes
  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  // Helper para buscar definição
  const getExerciseDef = (id: string): ExerciseDefinition | undefined => {
    return allExercises.find(e => e.id === id);
  };

  // Helper para gerar descrição amigável dos músculos trabalhados
  const getMuscleDescription = (def?: ExerciseDefinition): string => {
    if (!def) return 'Musculatura geral';
    const primary = def.primaryMuscles.map(m => MUSCLE_NAMES[m] || m);
    const secondary = def.secondaryMuscles ? def.secondaryMuscles.map(m => MUSCLE_NAMES[m] || m) : [];
    const combined = [...primary, ...secondary];
    return combined.slice(0, 3).join(' • ');
  };

  // Abrir editor para criar nova rotina
  const handleCreateNewRoutine = () => {
    setEditingRoutine(null);
    setViewMode('editor');
  };

  // Abrir editor para editar rotina existente
  const handleEditRoutine = (routine: Routine) => {
    setEditingRoutine(routine);
    setViewMode('editor');
  };


  // Iniciar treino da rotina
  const handlePlayRoutine = (routine: Routine) => {
    AgonStorageService.setActiveRoutine(routine.id);
    setRoutines(AgonStorageService.getRoutines());
    onRoutineUpdated();
    if (onStartRoutineDay) {
      onStartRoutineDay(routine, routine.days[0]);
    }
  };

  // Excluir rotina com confirmação e avisos estilizados
  const handleDeleteRoutine = (routineId: string, name: string) => {
    if (routines.length <= 1) {
      setModalConfig({
        isOpen: true,
        type: 'warning',
        title: 'Ação Não Permitida',
        message: 'Você precisa ter pelo menos uma rotina salva no aplicativo.',
        confirmText: 'Entendido'
      });
      return;
    }

    setModalConfig({
      isOpen: true,
      type: 'danger',
      title: 'Excluir Rotina?',
      message: `Deseja realmente excluir a rotina "${name}"? Todos os treinos e exercícios desta rotina serão apagados.`,
      confirmText: 'Excluir Rotina',
      cancelText: 'Cancelar',
      onConfirm: () => {
        AgonStorageService.deleteRoutine(routineId);
        const updated = AgonStorageService.getRoutines();
        setRoutines(updated);
        onRoutineUpdated();
      }
    });
  };

  // Alternar expansão de uma rotina
  const toggleRoutineExpanded = (routineId: string) => {
    setExpandedRoutineIds(prev => ({
      ...prev,
      [routineId]: !prev[routineId]
    }));
  };

  // Importar rotina pré-definida
  const handleImportTemplate = (template: Routine) => {
    const newRoutine: Routine = {
      ...template,
      id: 'routine_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      name: `${template.name} (Cópia)`,
      isActive: false,
      createdAt: new Date().toISOString()
    };
    AgonStorageService.saveRoutine(newRoutine);
    setRoutines(AgonStorageService.getRoutines());
    setIsImportModalOpen(false);
    onRoutineUpdated();

    setModalConfig({
      isOpen: true,
      type: 'success',
      title: 'Rotina Adicionada!',
      message: `A rotina "${newRoutine.name}" foi importada com sucesso para suas rotinas.`,
      confirmText: 'Continuar'
    });
  };

  // Se o usuário estiver criando ou editando, renderiza a página completa (sem pop-up!)
  if (viewMode === 'editor') {
    return (
      <RoutineEditorPage
        initialRoutine={editingRoutine}
        onSave={(_saved) => {
          setRoutines(AgonStorageService.getRoutines());
          setViewMode('list');
          onRoutineUpdated();
        }}
        onDelete={(routineId) => {
          AgonStorageService.deleteRoutine(routineId);
          setRoutines(AgonStorageService.getRoutines());
          setViewMode('list');
          onRoutineUpdated();
        }}
        onCancel={() => setViewMode('list')}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Header Idêntico ao Anexo: MINHAS ROTINAS + Botão Cinza Sólido + SUAS ROTINAS SALVAS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '4px' }}>
        <h2 style={{ 
          fontFamily: 'var(--font-display)', 
          fontSize: '1.35rem', 
          fontWeight: 800, 
          color: '#FFFFFF',
          textAlign: 'left',
          margin: 0,
          letterSpacing: '0.4px'
        }}>
          MINHAS ROTINAS
        </h2>

        {/* Botão + CRIAR NOVA ROTINA */}
        <button
          onClick={handleCreateNewRoutine}
          className="btn-create-routine-top"
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#4F5460')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#434750')}
        >
          <Plus size={18} strokeWidth={2.5} />
          CRIAR NOVA ROTINA
        </button>

        {/* Título da Seção: SUAS ROTINAS SALVAS */}
        <div style={{ marginTop: '8px' }}>
          <span style={{ 
            fontFamily: 'var(--font-display)', 
            fontSize: '0.80rem', 
            fontWeight: 800, 
            letterSpacing: '0.8px', 
            color: '#E0E3EB', 
            textTransform: 'uppercase' 
          }}>
            SUAS ROTINAS SALVAS
          </span>
        </div>
      </div>

      {/* 3. Lista de Cards de Rotinas com Design Leve e Bordas Sutis */}
      <div className="routines-cards-list">
          {routines.map((routine, rIdx) => {
            const isExpanded = !!expandedRoutineIds[routine.id];
            const totalExercises = routine.days.reduce((acc, d) => acc + d.exercises.length, 0);
            const totalCardios = routine.days.reduce((acc, d) => acc + d.cardios.length, 0);
            
            // Estimativa de duração (3 min por exercício médio + cardios)
            const estimatedMins = Math.max(30, Math.round(totalExercises * 3.5 + totalCardios * 15));

            return (
              <div
                key={routine.id}
                style={{
                  backgroundColor: '#151821',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '16px',
                  padding: '16px',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
                  transition: 'all 0.2s ease'
                }}
              >
                {/* Linha Superior: Número + Nome da Rotina e Botão Circular de Play */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ 
                      fontFamily: 'var(--font-display)', 
                      fontSize: '1.05rem', 
                      fontWeight: 800, 
                      color: '#FFFFFF',
                      margin: 0
                    }}>
                      {rIdx + 1}. {routine.name}
                    </h3>

                    {/* Linha de Metadados: Dias, Exercícios e Duração */}
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '8px', 
                      marginTop: '5px',
                      color: 'var(--text-secondary)',
                      fontSize: '0.74rem'
                    }}>
                      <span>{routine.days.length} {routine.days.length === 1 ? 'Dia' : 'Dias'}</span>
                      <span>•</span>
                      <span>{totalExercises} Exercícios</span>
                      <span>•</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <Clock size={11} />
                        ~{estimatedMins} min
                      </span>
                    </div>

                    {routine.description && (
                      <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        {routine.description}
                      </p>
                    )}
                  </div>

                  {/* Botões do Topo: Play Circular e Chevron de Expandir */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                    <button
                      onClick={() => handlePlayRoutine(routine)}
                      className="btn-play-circle"
                      title="Iniciar treino com esta rotina"
                      style={{
                        width: '36px',
                        height: '36px',
                        backgroundColor: '#212532',
                        color: '#FFFFFF',
                        border: 'none',
                        boxShadow: 'none'
                      }}
                    >
                      <Play size={14} fill="#FFFFFF" style={{ marginLeft: '2px' }} />
                    </button>

                    <button
                      onClick={() => toggleRoutineExpanded(routine.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-secondary)',
                        padding: '6px',
                        cursor: 'pointer',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title={isExpanded ? 'Ocultar detalhes' : 'Ver exercícios'}
                    >
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  </div>
                </div>

                {/* Resumo compacto de exercícios quando colapsado (Idêntico ao Anexo de Referência) */}
                {!isExpanded && (
                  <div style={{ marginTop: '10px', fontSize: '0.76rem', color: '#8E95A5', lineHeight: '1.45' }}>
                    {routine.days.flatMap(d => d.exercises).slice(0, 4).map(cfg => {
                      const def = getExerciseDef(cfg.exerciseId);
                      return `${def?.name || 'Exercício'} (${cfg.targetSets} Sets)`;
                    }).join(', ')}
                    {routine.days.flatMap(d => d.exercises).length > 4 ? ', etc.' : ''}
                  </div>
                )}

                {/* Ações da Rotina: EDITAR ROTINA e REMOVER ROTINA Embaixo (Mesmo Esquema do Botão de Criar Nova Rotina) */}
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '9px', 
                  marginTop: '16px',
                  paddingTop: '14px',
                  borderTop: '1px solid rgba(255, 255, 255, 0.06)'
                }}>
                  {/* Botão EDITAR ROTINA (Esquema idêntico ao botão + CRIAR NOVA ROTINA) */}
                  <button
                    onClick={() => handleEditRoutine(routine)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      backgroundColor: '#434750',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '13px 20px',
                      color: '#FFFFFF',
                      fontFamily: 'var(--font-display)',
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      letterSpacing: '0.6px',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      transition: 'background-color 0.2s ease',
                      boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#4F5460')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#434750')}
                  >
                    <Edit3 size={17} strokeWidth={2.5} />
                    EDITAR ROTINA
                  </button>

                  {/* Botão REMOVER ROTINA Embaixo (Mesmo esquema/formato, cor sólida vermelha sem transparência) */}
                  <button
                    onClick={() => handleDeleteRoutine(routine.id, routine.name)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      backgroundColor: '#DC2626',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '13px 20px',
                      color: '#FFFFFF',
                      fontFamily: 'var(--font-display)',
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      letterSpacing: '0.6px',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      transition: 'background-color 0.2s ease',
                      boxShadow: '0 2px 6px rgba(220, 38, 38, 0.35)'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#B91C1C')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#DC2626')}
                    title="Remover rotina"
                  >
                    <Trash2 size={17} strokeWidth={2.5} />
                    REMOVER ROTINA
                  </button>
                </div>

                {/* Seção Expandida: Lista de Dias e Exercícios com Ícones e Descrição Muscular */}
                {isExpanded && (
                  <div style={{ 
                    marginTop: '14px', 
                    paddingTop: '12px', 
                    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}>
                    {routine.days.map((day, dIdx) => (
                      <div 
                        key={day.id || dIdx}
                        style={{
                          backgroundColor: '#111319',
                          borderRadius: '12px',
                          padding: '12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px'
                        }}
                      >
                        {/* Título do Dia */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ 
                            fontFamily: 'var(--font-display)', 
                            fontSize: '0.85rem', 
                            fontWeight: 800, 
                            color: '#FFFFFF' 
                          }}>
                            {day.name}
                          </span>
                          <span style={{ fontSize: '0.70rem', color: 'var(--text-secondary)' }}>
                            {day.exercises.length} ex • {day.cardios.length} cardio
                          </span>
                        </div>

                        {/* Itens de Exercício com Ícones e Músculos Trabalhados */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {day.exercises.map((cfg, exIdx) => {
                            const exDef = getExerciseDef(cfg.exerciseId);
                            const muscleDesc = getMuscleDescription(exDef);

                            return (
                              <div
                                key={exIdx}
                                onClick={() => exDef && setInspectingExercise(exDef)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                  backgroundColor: '#161922',
                                  borderRadius: '8px',
                                  padding: '8px 10px',
                                  cursor: 'pointer',
                                  transition: 'background 0.15s'
                                }}
                                title="Toque para inspecionar no Mapa 2D"
                              >
                                {/* Ícone do Exercício */}
                                <div style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '6px',
                                  backgroundColor: '#202431',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}>
                                  <ExerciseIcon 
                                    category={exDef?.category} 
                                    equipment={exDef?.equipment}
                                    size={16} 
                                  />
                                </div>

                                {/* Nome e Descrição dos Músculos Trabalhados */}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <span style={{ 
                                    display: 'block', 
                                    fontSize: '0.82rem', 
                                    fontWeight: 700, 
                                    color: '#FFFFFF',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                  }}>
                                    {exDef?.name || cfg.customName || 'Exercício Personalizado'}
                                  </span>
                                  <span style={{ 
                                    display: 'block', 
                                    fontSize: '0.68rem', 
                                    color: 'var(--text-secondary)',
                                    marginTop: '1px',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                  }}>
                                    {muscleDesc}
                                  </span>
                                </div>

                                {/* Configuração de Séries x Reps */}
                                <div style={{
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  backgroundColor: '#1E2330',
                                  color: 'var(--text-secondary)',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  flexShrink: 0
                                }}>
                                  {cfg.targetSets}x{cfg.targetReps}
                                </div>
                              </div>
                            );
                          })}

                          {/* Cardios do Dia com o Mesmo Layout e Design dos Músculos */}
                          {day.cardios.map((c, cIdx) => (
                            <div
                              key={'cardio-' + cIdx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                padding: '8px 10px',
                                backgroundColor: '#161922',
                                borderRadius: '8px'
                              }}
                            >
                              <div style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '6px',
                                backgroundColor: 'rgba(0, 230, 118, 0.12)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--accent-green)',
                                flexShrink: 0
                              }}>
                                <CardioIcon type={c.cardioId} name={c.name} size={16} color="var(--accent-green)" />
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <span style={{
                                  display: 'block',
                                  fontSize: '0.82rem',
                                  fontWeight: 700,
                                  color: '#FFFFFF',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}>
                                  {c.name}
                                </span>
                                <span style={{ 
                                  display: 'block', 
                                  fontSize: '0.68rem', 
                                  color: 'var(--text-secondary)',
                                  marginTop: '1px',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  textTransform: 'capitalize'
                                }}>
                                  Cardio Aeróbico • Intensidade {c.intensity}
                                </span>
                              </div>

                              {/* Configuração de Duração e Km com acento verde */}
                              <div style={{
                                padding: '3px 8px',
                                borderRadius: '6px',
                                backgroundColor: 'rgba(0, 230, 118, 0.12)',
                                color: 'var(--accent-green)',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                flexShrink: 0
                              }}>
                                {c.durationMinutes} min{c.distanceKm ? ` • ${c.distanceKm} km` : ''}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

      {/* 4. Botão Inferior: + IMPORTAR ROTINA (Presets / Templates) */}
      <div style={{ marginTop: '6px', marginBottom: '24px' }}>
        <button
          onClick={() => setIsImportModalOpen(true)}
          className="btn-outline-create"
          style={{
            borderColor: 'rgba(255, 255, 255, 0.08)',
            backgroundColor: '#151821',
            color: 'var(--text-secondary)',
            fontSize: '0.84rem'
          }}
        >
          <Download size={16} />
          + Importar Modelo de Rotina
        </button>
      </div>

      {/* MODAL DE IMPORTAÇÃO DE TEMPLATES PRONTOS */}
      {isImportModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 800, color: '#FFFFFF' }}>
                  Modelos de Treino Agon
                </h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Escolha uma divisão consagrada para adicionar à sua lista
                </span>
              </div>
              <button
                onClick={() => setIsImportModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', paddingRight: '4px' }}>
              {PRELOADED_ROUTINE_TEMPLATES.map((template: Routine) => (
                <div
                  key={template.id}
                  style={{
                    backgroundColor: '#141720',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.92rem', fontWeight: 800, color: '#FFFFFF' }}>
                        {template.name}
                      </h4>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {template.description}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                    <span style={{ fontSize: '0.70rem', color: 'var(--text-muted)' }}>
                      {template.days.length} dias de treino estruturados
                    </span>

                    <button
                      onClick={() => handleImportTemplate(template)}
                      style={{
                        backgroundColor: 'var(--accent-blue)',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '6px 12px',
                        color: '#FFFFFF',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Importar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE ANATOMIA 2D QUANDO CLICA EM UM EXERCÍCIO */}
      {inspectingExercise && (
        <ExerciseMuscleModal
          exercise={inspectingExercise}
          onClose={() => setInspectingExercise(null)}
        />
      )}

      {/* Modal de Confirmações e Avisos Estilizado */}
      <AgonConfirmModal
        modal={modalConfig}
        onClose={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
