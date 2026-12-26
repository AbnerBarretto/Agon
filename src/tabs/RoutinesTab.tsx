import React, { useState } from 'react';
import type { Routine, RoutineDay, ExerciseDefinition, MuscleGroup } from '../types';
import { AgonStorageService } from '../services/storage';
import { PRELOADED_ROUTINE_TEMPLATES } from '../data/exerciseCatalog';
import { RoutineEditorPage } from '../components/RoutineEditorPage';
import { ExerciseMuscleModal } from '../components/ExerciseMuscleModal';
import { AgonConfirmModal, type AgonModalState } from '../components/AgonConfirmModal';
import { useHistoryLayer } from '../utils/historyStack';
import { useI18n } from '../i18n';
import { 
  Plus, 
  Play, 
  Edit3, 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  Download, 
  Check,
  X
} from 'lucide-react';

interface RoutinesTabProps {
  onRoutineUpdated: () => void;
  onStartRoutineDay?: (routine: Routine, day?: RoutineDay) => void;
}

const MUSCLE_NAMES: Record<MuscleGroup, string> = {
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
  lats: 'Costas',
  lower_back: 'Lombar',
  glutes: 'Glúteos',
  quads: 'Quadríceps',
  hamstrings: 'Posterior',
  calves: 'Panturrilhas'
};

export const RoutinesTab: React.FC<RoutinesTabProps> = ({ 
  onRoutineUpdated,
  onStartRoutineDay 
}) => {
  const { t, getCatalogName } = useI18n();
  const [routines, setRoutines] = useState<Routine[]>(() => AgonStorageService.getRoutines());
  const allExercises = AgonStorageService.getAllExercises();

  const [viewMode, setViewMode] = useState<'list' | 'editor'>('list');
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [expandedRoutineIds, setExpandedRoutineIds] = useState<Record<string, boolean>>({});
  const [inspectingExercise, setInspectingExercise] = useState<ExerciseDefinition | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  useHistoryLayer(isImportModalOpen, () => setIsImportModalOpen(false), 'import-routine-modal');

  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  const getExerciseDef = (id: string): ExerciseDefinition | undefined => {
    return allExercises.find(e => e.id === id);
  };

  const getMuscleDescription = (def?: ExerciseDefinition): string => {
    if (!def) return t('common.muscles.general');
    const primary = def.primaryMuscles.map(m => t(`common.muscles.${m}` as const) || MUSCLE_NAMES[m] || m);
    return primary.slice(0, 2).join(' • ');
  };

  const handleCreateNewRoutine = () => {
    setEditingRoutine(null);
    setViewMode('editor');
  };

  const handleEditRoutine = (routine: Routine) => {
    setEditingRoutine(routine);
    setViewMode('editor');
  };

  const handleSetActive = (routine: Routine) => {
    AgonStorageService.setActiveRoutine(routine.id);
    setRoutines(AgonStorageService.getRoutines());
    onRoutineUpdated();
  };

  const handlePlayRoutine = (routine: Routine, day?: RoutineDay) => {
    AgonStorageService.setActiveRoutine(routine.id);
    setRoutines(AgonStorageService.getRoutines());
    onRoutineUpdated();
    if (onStartRoutineDay) {
      onStartRoutineDay(routine, day || routine.days[0]);
    }
  };

  const handleDeleteRoutine = (routineId: string, name: string) => {
    if (routines.length <= 1) {
      setModalConfig({
        isOpen: true,
        type: 'warning',
        title: t('routines.keepOneTitle'),
        message: t('routines.keepOneMsg'),
        confirmText: t('common.actions.gotIt')
      });
      return;
    }

    setModalConfig({
      isOpen: true,
      type: 'danger',
      title: t('routines.deleteConfirmTitle'),
      message: t('routines.deleteConfirmMsg', { name }),
      confirmText: t('routines.deleteConfirmBtn'),
      cancelText: t('common.actions.cancel'),
      onConfirm: () => {
        AgonStorageService.deleteRoutine(routineId);
        const updated = AgonStorageService.getRoutines();
        setRoutines(updated);
        onRoutineUpdated();
      }
    });
  };

  const toggleRoutineExpanded = (routineId: string) => {
    setExpandedRoutineIds(prev => ({
      ...prev,
      [routineId]: !prev[routineId]
    }));
  };

  const handleImportTemplate = (template: Routine) => {
    const newRoutine: Routine = {
      ...template,
      id: 'routine_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      name: template.name,
      isActive: false,
      createdAt: new Date().toISOString()
    };
    AgonStorageService.saveRoutine(newRoutine);
    setRoutines(AgonStorageService.getRoutines());
    setIsImportModalOpen(false);
    onRoutineUpdated();
  };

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* 1. Cabeçalho e Ações de Criação */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
          <div>
            <h1 className="page-title">{t('routines.title')}</h1>
            <p className="page-subtitle">{t('routines.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="btn-secondary"
            style={{ width: 'auto', padding: '10px 14px', fontSize: '0.82rem' }}
          >
            <Download size={15} />
            <span>{t('routines.templatesBtn')}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleCreateNewRoutine}
          className="btn-primary"
        >
          <Plus size={18} strokeWidth={2.5} />
          <span>{t('routines.newRoutineBtn')}</span>
        </button>
      </section>

      {/* 2. Lista de Fichas Salvas */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <span className="section-label" style={{ marginBottom: '0' }}>
          {t('routines.yourRoutines', { count: routines.length })}
        </span>

        {routines.map((routine) => {
          const isExpanded = !!expandedRoutineIds[routine.id];
          const totalExercises = routine.days.reduce((acc, d) => acc + d.exercises.length, 0);
          const isActive = !!routine.isActive;

          return (
            <div
              key={routine.id}
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast)',
                borderRadius: '20px',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                transition: 'transform 0.15s ease'
              }}
            >
              {/* Topo do Card (mesmo padrão de cores do card da Home) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                <div
                  style={{ flex: 1, cursor: 'pointer', minWidth: 0 }}
                  onClick={() => toggleRoutineExpanded(routine.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.22rem', fontWeight: 800, color: 'var(--accent-contrast)', letterSpacing: '-0.2px', lineHeight: 1.2 }}>
                      {getCatalogName(routine.id, routine.name)}
                    </h3>
                    {isActive && (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '3px 9px',
                          borderRadius: '999px',
                          backgroundColor: 'color-mix(in srgb, var(--accent-contrast) 18%, transparent)',
                          color: 'var(--accent-contrast)'
                        }}
                      >
                        {t('routines.activeBadge')}
                      </span>
                    )}
                  </div>

                  <span style={{ fontSize: '0.82rem', color: 'var(--accent-contrast)', opacity: 0.78 }}>
                    {routine.days.length} {routine.days.length === 1 ? t('routines.daySingular') : t('routines.dayPlural')} • {t('routines.exercisesCount', { count: totalExercises })}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlayRoutine(routine)}
                  title={t('routines.startRoutineTitle')}
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    border: 'none',
                    backgroundColor: 'var(--accent-contrast)',
                    color: 'var(--accent-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                >
                  <Play size={18} fill="currentColor" style={{ marginLeft: '2px' }} />
                </button>
              </div>

              {/* Barra de Ações da Ficha */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: '12px',
                borderTop: '1px solid color-mix(in srgb, var(--accent-contrast) 16%, transparent)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => handleEditRoutine(routine)}
                    className="btn-ghost"
                    style={{ fontSize: '0.8rem', padding: '6px 10px', color: 'var(--accent-contrast)', opacity: 0.9 }}
                  >
                    <Edit3 size={14} />
                    <span>{t('common.actions.edit')}</span>
                  </button>

                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => handleSetActive(routine)}
                      className="btn-ghost"
                      style={{ fontSize: '0.8rem', padding: '6px 10px', color: 'var(--accent-contrast)', opacity: 0.9 }}
                    >
                      <Check size={14} />
                      <span>{t('routines.setActiveBtn')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeleteRoutine(routine.id, getCatalogName(routine.id, routine.name))}
                    className="btn-ghost"
                    style={{ fontSize: '0.8rem', padding: '6px 10px', color: 'var(--accent-contrast)', opacity: 0.65 }}
                    title={t('routines.deleteRoutineTitle')}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleRoutineExpanded(routine.id)}
                  className="btn-ghost"
                  style={{ fontSize: '0.8rem', padding: '6px 8px', color: 'var(--accent-contrast)', opacity: 0.9 }}
                >
                  <span>{isExpanded ? t('routines.hideDays') : t('routines.showDays')}</span>
                  {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
              </div>

              {/* Detalhamento dos Dias quando Expandido */}
              {isExpanded && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '6px' }}>
                  {routine.days.map((day, dIdx) => (
                    <div
                      key={day.id || dIdx}
                      style={{
                        backgroundColor: 'var(--bg-primary)',
                        color: 'var(--text-primary)',
                        borderRadius: '14px',
                        padding: '14px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', fontWeight: 700 }}>
                          {dIdx + 1}. {getCatalogName(day.id, day.name.replace(/^Treino\s+[A-Za-z0-9]+\s*[-:]\s*/i, '').trim() || day.name)}
                        </strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {t('routines.exercisesShort', { count: day.exercises.length })}
                        </span>
                      </div>

                      <div className="clean-list">
                        {day.exercises.map((exCfg, eIdx) => {
                          const def = getExerciseDef(exCfg.exerciseId);
                          return (
                            <div
                              key={exCfg.exerciseId + '-' + eIdx}
                              onClick={() => def && setInspectingExercise(def)}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '8px 0',
                                borderBottom: eIdx < day.exercises.length - 1 ? '1px solid var(--divider)' : 'none',
                                cursor: def ? 'pointer' : 'default',
                                fontSize: '0.84rem'
                              }}
                            >
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <span style={{ fontWeight: 600, color: 'var(--text-primary)', display: 'block' }}>
                                  {def ? getCatalogName(def.id, def.name) : exCfg.exerciseId}
                                </span>
                                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                  {getMuscleDescription(def)}
                                </span>
                              </div>
                              <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.8rem', flexShrink: 0 }}>
                                {exCfg.targetSets} × {exCfg.targetReps}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Modal de Modelos Prontos */}
      {isImportModalOpen && (
        <div className="modal-overlay" onClick={() => setIsImportModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800 }}>
                  {t('routines.templatesModalTitle')}
                </h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {t('routines.templatesModalSubtitle')}
                </p>
              </div>
              <button onClick={() => setIsImportModalOpen(false)} className="icon-btn" style={{ width: '34px', height: '34px' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {PRELOADED_ROUTINE_TEMPLATES.map((tpl) => (
                <div key={tpl.id} className="surface-block" style={{ padding: '16px' }}>
                  <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 800, marginBottom: '4px' }}>
                    {getCatalogName(tpl.id, tpl.name)}
                  </h4>
                  {tpl.description && (
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                      {tpl.description}
                    </p>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      {t('routines.templateDaysCount', { count: tpl.days.length })}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleImportTemplate(tpl)}
                      className="btn-primary"
                      style={{ width: 'auto', padding: '8px 16px', fontSize: '0.82rem', borderRadius: '10px' }}
                    >
                      {t('routines.useTemplateBtn')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {inspectingExercise && (
        <ExerciseMuscleModal
          exercise={inspectingExercise}
          onClose={() => setInspectingExercise(null)}
        />
      )}

      <AgonConfirmModal
        modal={modalConfig}
        onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
