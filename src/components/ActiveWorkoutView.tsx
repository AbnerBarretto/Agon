import React from 'react';
import type { RoutineDay, WorkoutSession, CardioIntensity } from '../types';
import {
  Timer,
  Check,
  Plus,
  ArrowLeft,
  Activity,
  ChevronDown,
  ChevronUp,
  X,
  Flame,
  Trash2,
} from 'lucide-react';
import { ExerciseMuscleModal } from './ExerciseMuscleModal';
import { AgonConfirmModal } from './AgonConfirmModal';
import { useI18n } from '../i18n';
import { useActiveWorkoutViewModel } from '../hooks/useActiveWorkoutViewModel';
import { formatWorkoutTimer } from '../services/workoutEngine';

interface ActiveWorkoutViewProps {
  routineDay: RoutineDay;
  routineName: string;
  onFinish: (session: WorkoutSession) => void;
  onCancel: () => void;
}

export const ActiveWorkoutView: React.FC<ActiveWorkoutViewProps> = ({
  routineDay,
  routineName,
  onFinish,
  onCancel,
}) => {
  const { t, formatNumber, getCatalogName } = useI18n();
  const {
    secondsElapsed,
    restSecondsLeft,
    isRestRunning,
    collapsedExercises,
    setMenuTarget,
    setSetMenuTarget,
    modalConfig,
    closeModal,
    previousRefs,
    exercises,
    cardios,
    isFinishing,
    setIsFinishing,
    bodyweightInput,
    setBodyweightInput,
    workoutNotes,
    setWorkoutNotes,
    activeMuscleExercise,
    closeMuscleModal,
    totalVolumeKg,
    totalSetsCount,
    completedSetsCount,
    progressPercent,
    cleanDayTitle,
    requestDiscardWorkout,
    handleOpenMuscleModal,
    toggleManualRest,
    stopRestTimer,
    adjustRestTime,
    toggleExerciseCollapsed,
    toggleSetCompleted,
    updateSetWeight,
    updateSetReps,
    addExtraSet,
    addWarmupSet,
    removeSpecificSet,
    removeLastSet,
    toggleCardioCompleted,
    updateCardioIntensity,
    updateCardioDuration,
    handleOpenFinishModal,
    handleConfirmFinish,
  } = useActiveWorkoutViewModel({
    routineDay,
    routineName,
    onFinish,
    onCancel,
  });

  return (
    <div style={{ paddingBottom: isRestRunning ? '110px' : '40px' }}>
      {/* 1. Barra Superior Fixa da Sessão */}
      <div 
        style={{
          position: 'sticky',
          top: '0',
          zIndex: 40,
          backgroundColor: 'var(--bg-primary)',
          padding: '8px 0 16px',
          marginBottom: '20px',
          borderBottom: '1px solid var(--divider)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <button
            onClick={requestDiscardWorkout}
            className="btn-ghost"
            style={{ padding: '6px 8px', marginLeft: '-8px' }}
          >
            <ArrowLeft size={18} />
            <span>{t('workout.active.leave')}</span>
          </button>

          {/* Cronômetro Geral Tabular */}
          <div className="tabular-nums" style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: '1.1rem',
            color: 'var(--text-primary)'
          }}>
            <Timer size={16} />
            <span>{formatWorkoutTimer(secondsElapsed)}</span>
          </div>

          <button
            type="button"
            onClick={toggleManualRest}
            className="btn-secondary"
            style={{ padding: '7px 12px', fontSize: '0.8rem', borderRadius: '999px' }}
          >
            {isRestRunning
              ? t('workout.active.restActiveLabel', { time: formatWorkoutTimer(restSecondsLeft) })
              : t('workout.active.restDefaultLabel')}
          </button>
        </div>

        {/* Título e Barra de Progresso Minimalista */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {getCatalogName(routineDay.id, cleanDayTitle)}
          </h1>
          <span className="tabular-nums" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {t('workout.active.setsProgress', { done: completedSetsCount, total: totalSetsCount })}
          </span>
        </div>

        <div style={{ width: '100%', height: '4px', backgroundColor: 'var(--bg-surface)', borderRadius: '999px', overflow: 'hidden' }}>
          <div 
            style={{ 
              width: `${progressPercent}%`, 
              height: '100%', 
              backgroundColor: 'var(--accent-primary)', 
              transition: 'width 0.25s ease'
            }} 
          />
        </div>
      </div>

      {/* 2. Lista Inteligente de Exercícios */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {exercises.map((ex, exIdx) => {
          const doneCount = ex.sets.filter(s => s.completed).length;
          const allSetsDone = doneCount === ex.sets.length && ex.sets.length > 0;
          const isCollapsed = !!collapsedExercises[exIdx];
          const prevRef = previousRefs[ex.exerciseId];

          return (
            <div 
              key={ex.exerciseId + '-' + exIdx} 
              className="surface-block"
              style={{
                padding: isCollapsed ? '14px 18px' : '18px',
                opacity: allSetsDone && isCollapsed ? 0.72 : 1,
                border: '1px solid var(--border-medium)',
                transition: 'all 0.2s ease'
              }}
            >
              {/* Cabeçalho do Exercício */}
              <div 
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer'
                }}
                onClick={() => toggleExerciseCollapsed(exIdx)}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="tabular-nums" style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: allSetsDone ? 'var(--accent-emerald)' : 'var(--text-muted)'
                    }}>
                      {allSetsDone ? '✓' : `0${exIdx + 1}`}
                    </span>
                    <h3 style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.05rem',
                      fontWeight: 800,
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {getCatalogName(ex.exerciseId, ex.exerciseName)}
                    </h3>
                  </div>

                  {/* Memória da Última Carga */}
                  {!isCollapsed && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '3px' }}>
                      <span className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        {prevRef
                          ? t('workout.active.lastSession', {
                              weight: prevRef.bestWeightKg,
                              reps: prevRef.bestReps
                            })
                          : t('workout.active.firstTime')}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenMuscleModal(ex.exerciseId, ex.exerciseName);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          cursor: 'pointer'
                        }}
                      >
                        <Activity size={12} />
                        <span>{t('workout.active.musclesBtn')}</span>
                      </button>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <span className="tabular-nums" style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: allSetsDone ? 'var(--accent-emerald)' : 'var(--text-secondary)'
                  }}>
                    {doneCount}/{ex.sets.length}
                  </span>
                  {isCollapsed ? <ChevronDown size={18} color="var(--text-muted)" /> : <ChevronUp size={18} color="var(--text-muted)" />}
                </div>
              </div>

              {/* Tabela de Séries (Visível quando expandido) */}
              {!isCollapsed && (
                <div style={{ marginTop: '16px' }}>
                  <div className="set-table-header">
                    <span>{t('workout.active.colSet')}</span>
                    <span>{t('workout.active.colKg')}</span>
                    <span>{t('workout.active.colReps')}</span>
                    <span>{t('workout.active.colDone')}</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {ex.sets.map((s, sIdx) => (
                      <div
                        key={`${exIdx}-${sIdx}-${s.isWarmup ? 'w' : s.setNumber}`}
                        className={`set-table-row ${s.completed ? 'completed' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => setSetMenuTarget({ exIdx, setIdx: sIdx })}
                          className="tabular-nums"
                          title={t('workout.active.setOptionsTitle')}
                          style={{
                            width: '32px',
                            height: '34px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: s.isWarmup
                              ? 'rgba(245, 158, 11, 0.14)'
                              : 'var(--bg-input)',
                            fontFamily: 'var(--font-display)',
                            fontWeight: 800,
                            fontSize: '0.86rem',
                            color: s.completed
                              ? 'var(--accent-emerald)'
                              : s.isWarmup
                                ? '#D97706'
                                : 'var(--text-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto',
                            cursor: 'pointer'
                          }}
                        >
                          {s.isWarmup ? 'A' : s.setNumber}
                        </button>

                        <input
                          type="number"
                          inputMode="decimal"
                          value={s.weightKg}
                          onChange={(e) => updateSetWeight(exIdx, sIdx, parseFloat(e.target.value) || 0)}
                          className="set-input"
                          aria-label={t('workout.active.weightAria', { num: s.setNumber })}
                        />

                        <input
                          type="number"
                          inputMode="numeric"
                          value={s.reps}
                          onChange={(e) => updateSetReps(exIdx, sIdx, parseInt(e.target.value) || 0)}
                          className="set-input"
                          aria-label={t('workout.active.repsAria', { num: s.setNumber })}
                        />

                        <button
                          type="button"
                          onClick={() => toggleSetCompleted(exIdx, sIdx)}
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '10px',
                            border: 'none',
                            backgroundColor: s.completed ? 'var(--accent-primary)' : 'var(--bg-input)',
                            color: s.completed ? 'var(--accent-contrast)' : 'var(--text-muted)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            margin: '0 auto',
                            transition: 'all 0.15s ease'
                          }}
                          aria-label={t('workout.active.completeAria', { num: s.setNumber })}
                        >
                          <Check size={18} strokeWidth={2.6} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Ações rápidas de série (+ Série / - Série) */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--divider)' }}>
                    <button
                      type="button"
                      onClick={() => addExtraSet(exIdx)}
                      className="btn-ghost"
                      style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                    >
                      <Plus size={14} />
                      <span>{t('workout.active.addSet')}</span>
                    </button>

                    {ex.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLastSet(exIdx)}
                        className="btn-ghost"
                        style={{ fontSize: '0.78rem', padding: '6px 10px', color: 'var(--text-muted)' }}
                      >
                        {t('workout.active.removeLastSet')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Cardios se houver na rotina */}
        {cardios.length > 0 && (
          <div className="surface-block">
            <span className="section-label">{t('workout.active.cardioLabel')}</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {cardios.map((c, idx) => (
                <div key={c.cardioId + idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div>
                    <strong style={{ fontSize: '0.95rem', display: 'block' }}>{getCatalogName(c.cardioId, c.name)}</strong>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '6px', alignItems: 'center' }}>
                      <input
                        type="number"
                        value={c.durationMinutes}
                        onChange={(e) => updateCardioDuration(idx, parseInt(e.target.value) || 0)}
                        className="set-input"
                        style={{ width: '70px', padding: '6px' }}
                      />
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('workout.active.minutesShort')}</span>
                      <select
                        value={c.intensity}
                        onChange={(e) => updateCardioIntensity(idx, e.target.value as CardioIntensity)}
                        className="set-input"
                        style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }}
                      >
                        <option value="leve">{t('common.cardioIntensity.leve')}</option>
                        <option value="moderado">{t('common.cardioIntensity.moderado')}</option>
                        <option value="intenso">{t('common.cardioIntensity.intenso')}</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCardioCompleted(idx)}
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: c.completed ? 'var(--accent-primary)' : 'var(--bg-input)',
                      color: c.completed ? 'var(--accent-contrast)' : 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <Check size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Botão Principal de Concluir Treino */}
      <div style={{ marginTop: '28px' }}>
        <button
          type="button"
          onClick={handleOpenFinishModal}
          className="btn-primary"
          style={{ padding: '17px 24px', fontSize: '1rem' }}
        >
          <Check size={20} strokeWidth={2.5} />
          <span>{t('workout.active.finishWorkout', { volume: formatNumber(totalVolumeKg) })}</span>
        </button>
      </div>

      {/* 4. Barra Flutuante Automática de Descanso (Não bloqueia a visão do treino) */}
      {isRestRunning && (
        <div
          style={{
            position: 'fixed',
            bottom: 'calc(76px + var(--safe-bottom))',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 32px)',
            maxWidth: '480px',
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-contrast)',
            borderRadius: '18px',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: 'var(--shadow-floating)',
            zIndex: 60
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Timer size={18} />
            <div>
              <span style={{ fontSize: '0.7rem', opacity: 0.75, display: 'block', lineHeight: 1 }}>
                {t('workout.active.restBarTitle')}
              </span>
              <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800 }}>
                {formatWorkoutTimer(restSecondsLeft)}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={() => adjustRestTime(-15)}
              style={{
                background: 'rgba(128,128,128,0.22)',
                color: 'inherit',
                border: 'none',
                borderRadius: '8px',
                padding: '6px 10px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              -15s
            </button>
            <button
              type="button"
              onClick={() => adjustRestTime(15)}
              style={{
                background: 'rgba(128,128,128,0.22)',
                color: 'inherit',
                border: 'none',
                borderRadius: '8px',
                padding: '6px 10px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              +15s
            </button>
            <button
              type="button"
              onClick={stopRestTimer}
              style={{
                background: 'transparent',
                color: 'inherit',
                border: 'none',
                padding: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
              title={t('workout.active.skipRest')}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* 5. Modal Limpo de Resumo e Finalização do Treino */}
      {isFinishing && (
        <div className="modal-overlay" onClick={() => setIsFinishing(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, marginBottom: '4px' }}>
              {t('workout.active.summaryTitle')}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
              {t('workout.active.summarySubtitle', {
                day: getCatalogName(routineDay.id, cleanDayTitle),
                duration: formatWorkoutTimer(secondsElapsed)
              })}
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              marginBottom: '24px'
            }}>
              <div className="surface-block" style={{ padding: '14px' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>
                  {t('workout.active.totalVolumeLabel')}
                </span>
                <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
                  {formatNumber(totalVolumeKg)} kg
                </span>
              </div>

              <div className="surface-block" style={{ padding: '14px' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>
                  {t('workout.active.setsDoneLabel')}
                </span>
                <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
                  {t('workout.active.setsOfTotal', { done: completedSetsCount, total: totalSetsCount })}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  {t('workout.active.bodyweightLabel')}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder={t('workout.active.bodyweightPlaceholder')}
                  value={bodyweightInput}
                  onChange={(e) => setBodyweightInput(e.target.value)}
                  className="agon-input"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  {t('workout.active.notesLabel')}
                </label>
                <input
                  type="text"
                  placeholder={t('workout.active.notesPlaceholder')}
                  value={workoutNotes}
                  onChange={(e) => setWorkoutNotes(e.target.value)}
                  className="agon-input"
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button type="button" onClick={handleConfirmFinish} className="btn-primary">
                {t('workout.active.saveToHistory')}
              </button>
              <button type="button" onClick={() => setIsFinishing(false)} className="btn-secondary">
                {t('workout.active.backToWorkout')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup de Ações da Série (Add Série, Aquecimento, Excluir, Cancelar) */}
      {setMenuTarget && exercises[setMenuTarget.exIdx]?.sets[setMenuTarget.setIdx] && (() => {
        const targetEx = exercises[setMenuTarget.exIdx];
        const targetSet = targetEx.sets[setMenuTarget.setIdx];
        const canDelete = targetEx.sets.length > 1;
        return (
          <div className="modal-overlay" onClick={() => setSetMenuTarget(null)}>
            <div
              className="modal-content"
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: '420px', padding: '24px 20px calc(28px + var(--safe-bottom))' }}
            >
              <div style={{ marginBottom: '18px' }}>
                <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>
                  {getCatalogName(targetEx.exerciseId, targetEx.exerciseName)}
                </span>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {targetSet.isWarmup
                    ? t('workout.active.warmupSetTitle')
                    : t('workout.active.workingSetTitle', { num: targetSet.setNumber })}
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    addExtraSet(setMenuTarget.exIdx, setMenuTarget.setIdx);
                    setSetMenuTarget(null);
                  }}
                  className="surface-row interactive"
                  style={{ width: '100%', justifyContent: 'flex-start' }}
                >
                  <Plus size={18} />
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.94rem' }}>
                    {t('workout.active.addAnotherSet')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    addWarmupSet(setMenuTarget.exIdx, setMenuTarget.setIdx);
                    setSetMenuTarget(null);
                  }}
                  className="surface-row interactive"
                  style={{ width: '100%', justifyContent: 'flex-start' }}
                >
                  <Flame size={18} color="#D97706" />
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.94rem' }}>
                    {t('workout.active.addWarmupSet')}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!canDelete}
                  onClick={() => {
                    if (!canDelete) return;
                    removeSpecificSet(setMenuTarget.exIdx, setMenuTarget.setIdx);
                    setSetMenuTarget(null);
                  }}
                  className="surface-row interactive"
                  style={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    color: canDelete ? 'var(--accent-crimson)' : 'var(--text-muted)',
                    opacity: canDelete ? 1 : 0.45,
                    cursor: canDelete ? 'pointer' : 'not-allowed'
                  }}
                >
                  <Trash2 size={18} />
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.94rem' }}>
                    {canDelete ? t('workout.active.deleteSet') : t('workout.active.deleteSetMin')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSetMenuTarget(null)}
                  className="btn-secondary"
                  style={{ width: '100%', marginTop: '6px' }}
                >
                  {t('common.actions.cancel')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal de Anatomia do Exercício */}
      {activeMuscleExercise && (
        <ExerciseMuscleModal
          exercise={activeMuscleExercise}
          onClose={closeMuscleModal}
        />
      )}

      {/* Modal de Confirmação */}
      <AgonConfirmModal
        modal={modalConfig}
        onClose={closeModal}
      />
    </div>
  );
};
