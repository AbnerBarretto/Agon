import React, { useState } from 'react';
import type { ThemeMode } from '../services/storage';
import type { UserProfile } from '../types';
import {
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  FileJson,
  X
} from 'lucide-react';
import { AgonConfirmModal } from '../components/AgonConfirmModal';
import { AgonStreakMascot } from '../components/AgonStreakMascot';
import { SettingsPage } from '../components/SettingsPage';
import { MuscleMapTab } from './MuscleMapTab';
import { useProgressViewModel } from '../hooks/useProgressViewModel';
import {
  formatChartBarVolume,
  formatVolumeDisplay
} from '../utils/volumeFormat';
import { getDaysSinceLastWorkout, isStreakActive } from '../services/notificationEngine';
import { AgonStorageService } from '../services/storage';

interface ProgressTabProps {
  currentUser: UserProfile;
  onLogout: () => void;
  onDataChanged: () => void;
  theme?: ThemeMode;
  onChangeTheme?: (theme: ThemeMode) => void;
  isSettingsOpen?: boolean;
  onCloseSettings?: () => void;
  onOpenPrivacyPolicy?: () => void;
  onOpenDownload?: () => void;
  initialSection?: 'overview' | 'body';
}

export const ProgressTab: React.FC<ProgressTabProps> = ({
  currentUser,
  onLogout,
  onDataChanged,
  theme,
  onChangeTheme,
  isSettingsOpen,
  onCloseSettings,
  onOpenPrivacyPolicy,
  onOpenDownload,
  initialSection = 'overview'
}) => {
  const [section, setSection] = useState<'overview' | 'body'>(initialSection);
  const {
    t,
    formatNumber,
    volumeMetrics,
    streakStatus,
    sessions,
    chartView,
    setChartView,
    currentChartData,
    maxChartVal,
    expandedSessionId,
    setExpandedSessionId,
    isExportModalOpen,
    setIsExportModalOpen,
    activeTheme,
    handleChangeTheme,
    modalConfig,
    closeModal,
    handleExportJson,
    handleExportAgonCsv,
    handleExportHevyCsv,
    handleImportBackup,
    handleRequestDeleteAccount,
    handleShowInfoModal,
    handleTranslateExercises
  } = useProgressViewModel({ theme, onChangeTheme, onLogout, onDataChanged });

  const isStreakOnFire =
    isStreakActive(streakStatus, getDaysSinceLastWorkout(currentUser, sessions)) &&
    AgonStorageService.getInAppStreakAlert() === null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Seletor de Sub-aba: Evolução | Corpo */}
      <div
        className="segmented-control"
        role="tablist"
        aria-label={t('body.progress.title')}
        style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={section === 'overview'}
          onClick={() => setSection('overview')}
          className={`segmented-item ${section === 'overview' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
        >
          {t('common.nav.progress')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'body'}
          onClick={() => setSection('body')}
          className={`segmented-item ${section === 'body' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
        >
          {t('common.nav.body')}
        </button>
      </div>

      {section === 'body' ? (
        <MuscleMapTab onDataChanged={onDataChanged} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* 1. Cabeçalho & Resumo Geral de Volume */}
      <section>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '20px'
          }}
        >
          <div>
            <h1 className="page-title">{t('body.progress.title')}</h1>
            <p className="page-subtitle" style={{ marginBottom: 0 }}>
              {t('body.progress.subtitle')}
            </p>
          </div>

          {isStreakOnFire && (
            <div
              data-testid="progress-mascot-on-fire"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                flexShrink: 0
              }}
            >
              <AgonStreakMascot mood="on_fire" size={76} />
            </div>
          )}
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '12px',
          paddingTop: '16px',
          borderTop: '1px solid var(--divider)'
        }}>
          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              {t('body.progress.streakLabel')}
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {streakStatus.currentStreakDays} {streakStatus.currentStreakDays === 1 ? t('workout.daySingular') : t('workout.dayPlural')}
            </span>
          </div>

          <div style={{ minWidth: 0 }}>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              {t('body.progress.weekLabel')}
            </span>
            <span
              className="tabular-nums"
              style={{
                display: 'block',
                fontFamily: 'var(--font-display)',
                fontSize: '1.35rem',
                fontWeight: 800,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {formatVolumeDisplay(volumeMetrics.weeklyVolumeKg, formatNumber)}
            </span>
          </div>

          <div style={{ minWidth: 0 }}>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              {t('body.progress.monthLabel')}
            </span>
            <span
              className="tabular-nums"
              style={{
                display: 'block',
                fontFamily: 'var(--font-display)',
                fontSize: '1.35rem',
                fontWeight: 800,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {formatVolumeDisplay(volumeMetrics.monthlyVolumeKg, formatNumber)}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Gráfico Minimalista de Volume */}
      <section className="surface-block" style={{ overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 800 }}>
              {t('body.progress.volumeMoved')}
            </h3>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              {t('body.progress.allTimeTotal', {
                volume: formatVolumeDisplay(volumeMetrics.totalAllTimeVolumeKg, formatNumber, {
                  includeUnit: false
                })
              })}
            </span>
          </div>

          <div className="segmented-control" style={{ backgroundColor: 'var(--bg-primary)', maxWidth: '100%' }}>
            {(['daily', 'weekly', 'monthly'] as const).map(v => (
              <button
                key={v}
                type="button"
                onClick={() => setChartView(v)}
                className={`segmented-item ${chartView === v ? 'active' : ''}`}
              >
                {v === 'daily'
                  ? t('body.progress.chart7Days')
                  : v === 'weekly'
                    ? t('body.progress.chartWeeks')
                    : t('body.progress.chartMonths')}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            height: '148px',
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.max(1, currentChartData.length)}, minmax(0, 1fr))`,
            alignItems: 'end',
            gap: '6px',
            padding: '12px 0 0',
            width: '100%'
          }}
        >
          {currentChartData.map((bar, bIdx) => {
            const heightPercent = bar.val > 0 ? Math.max(10, (bar.val / maxChartVal) * 100) : 4;
            return (
              <div
                key={bIdx}
                style={{
                  minWidth: 0,
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  height: '100%',
                  justifyContent: 'flex-end',
                  gap: '6px'
                }}
              >
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: '0.64rem',
                    color: 'var(--text-secondary)',
                    fontWeight: 600,
                    maxWidth: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {formatChartBarVolume(bar.val)}
                </span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: '34px',
                    height: `${heightPercent}%`,
                    backgroundColor: bar.val > 0 ? 'var(--accent-primary)' : 'var(--divider)',
                    borderRadius: '6px 6px 2px 2px',
                    transition: 'height 0.25s ease'
                  }}
                />
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: '0.64rem',
                    color: 'var(--text-muted)',
                    fontWeight: 600,
                    maxWidth: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {bar.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Histórico Real de Sessões */}
      <section>
        <span className="section-label">
          {t('body.progress.sessionHistory', { count: sessions.length })}
        </span>

        {sessions.length === 0 ? (
          <div className="surface-block" style={{ textAlign: 'center', padding: '28px 20px' }}>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              {t('body.progress.emptyHistory')}
            </p>
          </div>
        ) : (
          <div className="clean-list">
            {sessions.slice(0, 15).map((s) => {
              const isExpanded = expandedSessionId === s.id;
              return (
                <div
                  key={s.id}
                  style={{
                    padding: '14px 0',
                    borderBottom: '1px solid var(--divider)'
                  }}
                >
                  <div 
                    onClick={() => setExpandedSessionId(isExpanded ? null : s.id)}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', gap: '12px' }}
                  >
                    <div>
                      <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {s.dayName.replace(/^Treino\s+[A-Za-z0-9]+\s*[-:]\s*/i, '').trim() || s.dayName}
                      </h4>
                      <span className="tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {s.date.split('-').reverse().join('/')} • {Math.max(1, Math.round(s.durationSeconds / 60))} min
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <span
                        className="tabular-nums"
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontWeight: 800,
                          fontSize: '0.95rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {formatVolumeDisplay(s.totalVolumeKg, formatNumber)}
                      </span>
                      {isExpanded ? <ChevronUp size={16} color="var(--text-muted)" /> : <ChevronDown size={16} color="var(--text-muted)" />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="surface-block" style={{ marginTop: '12px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {s.exercises.map((ex, idx) => {
                        const completedSets = ex.sets.filter(st => st.completed);
                        if (completedSets.length === 0) return null;
                        return (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', gap: '8px' }}>
                            <span style={{ fontWeight: 600 }}>{ex.exerciseName}</span>
                            <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                              {completedSets.map(st => `${st.weightKg}kg×${st.reps}`).join(', ')}
                            </span>
                          </div>
                        );
                      })}
                      {s.notes && (
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px', paddingTop: '8px', borderTop: '1px solid var(--divider)' }}>
                          {t('body.progress.notePrefix', { note: s.notes })}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quando isSettingsOpen é controlado pelo App (engrenagem no topbar), abre página estilo Instagram; caso contrário, mantém inline */}
      {(isSettingsOpen === undefined || isSettingsOpen) && (
        <SettingsPage
          currentUser={currentUser}
          theme={activeTheme}
          onChangeTheme={handleChangeTheme}
          onClose={() => onCloseSettings?.()}
          onOpenExportModal={() => setIsExportModalOpen(true)}
          onImportBackup={handleImportBackup}
          onOpenPrivacyPolicy={onOpenPrivacyPolicy}
          onOpenDownload={onOpenDownload}
          onShowInfoModal={handleShowInfoModal}
          onRequestDeleteAccount={handleRequestDeleteAccount}
          onTranslateExercises={handleTranslateExercises}
          onLogout={onLogout}
          inlineMode={isSettingsOpen === undefined}
        />
      )}

      {isExportModalOpen && (
        <div className="modal-overlay" onClick={() => setIsExportModalOpen(false)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '420px', padding: '24px 20px calc(28px + var(--safe-bottom))' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800 }}>
                  {t('body.progress.exportModalTitle')}
                </h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {t('body.progress.exportModalSubtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                className="icon-btn"
                style={{ width: '34px', height: '34px' }}
                aria-label={t('body.progress.exportModalCloseAria')}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                onClick={handleExportHevyCsv}
                className="surface-row interactive"
                style={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left', gap: '12px' }}
              >
                <FileSpreadsheet size={20} color="#6366f1" />
                <div>
                  <strong style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>
                    {t('body.progress.exportHevyTitle')}
                  </strong>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {t('body.progress.exportHevyDesc')}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={handleExportAgonCsv}
                className="surface-row interactive"
                style={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left', gap: '12px' }}
              >
                <FileSpreadsheet size={20} />
                <div>
                  <strong style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>
                    {t('body.progress.exportAgonTitle')}
                  </strong>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {t('body.progress.exportAgonDesc')}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="surface-row interactive"
                style={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left', gap: '12px' }}
              >
                <FileJson size={20} />
                <div>
                  <strong style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>
                    {t('body.progress.exportJsonTitle')}
                  </strong>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {t('body.progress.exportJsonDesc')}
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      <AgonConfirmModal
        modal={modalConfig}
        onClose={closeModal}
      />
        </div>
      )}
    </div>
  );
};
