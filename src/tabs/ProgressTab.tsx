import React, { useState } from 'react';
import { AgonStorageService, formatDateKey } from '../services/storage';
import type { UserProfile } from '../types';
import { 
  Download, 
  Upload, 
  LogOut, 
  Trash2,
  ChevronDown, 
  ChevronUp,
  FileSpreadsheet,
  FileJson,
  X
} from 'lucide-react';
import { AgonConfirmModal, type AgonModalState } from '../components/AgonConfirmModal';
import { useHistoryLayer } from '../utils/historyStack';
import { exportTextFile } from '../utils/nativeBridge';
import { useI18n } from '../i18n';

interface ProgressTabProps {
  currentUser: UserProfile;
  onLogout: () => void;
  onDataChanged: () => void;
}

export const ProgressTab: React.FC<ProgressTabProps> = ({
  currentUser,
  onLogout,
  onDataChanged
}) => {
  const { lang, setLang, t, formatNumber } = useI18n();
  const volumeMetrics = AgonStorageService.getVolumeMetrics();
  const streakStatus = AgonStorageService.getStreakStatus(lang);
  const sessions = AgonStorageService.getWorkoutSessions();

  const [chartView, setChartView] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  useHistoryLayer(isExportModalOpen, () => setIsExportModalOpen(false), 'export-options-modal');

  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    exportTextFile(filename, content, mimeType);
    setIsExportModalOpen(false);
  };

  const handleExportJson = () => {
    downloadFile(
      AgonStorageService.exportDataJSON(),
      `agon_backup_${formatDateKey()}.json`,
      'application/json'
    );
  };

  const handleExportAgonCsv = () => {
    downloadFile(
      AgonStorageService.exportDataCSV(),
      `agon_treinos_${formatDateKey()}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const handleExportHevyCsv = () => {
    downloadFile(
      AgonStorageService.exportHevyCSV(),
      `hevy_workouts_${formatDateKey()}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isCsv = file.name.toLowerCase().endsWith('.csv') || file.type.includes('csv');

    const processContent = (content: string) => {
      const trimmed = content.trim();
      if (isCsv || (!trimmed.startsWith('{') && !trimmed.startsWith('['))) {
        const result = AgonStorageService.importDataCSV(content);
        if (result.ok) {
          const formatLabel = result.format === 'hevy' ? 'Hevy' : 'Agon';
          setModalConfig({
            isOpen: true,
            type: result.emptyFile ? 'info' : 'success',
            title: result.emptyFile
              ? t('common.sharedImport.emptyTitle')
              : t('common.sharedImport.importedTitle'),
            message: result.emptyFile
              ? t('common.sharedImport.emptyMsg', { format: formatLabel })
              : result.importedCount > 0
                ? t('common.sharedImport.importedMsg', {
                    count: result.importedCount,
                    label:
                      result.importedCount === 1
                        ? t('common.sharedImport.sessionSingular')
                        : t('common.sharedImport.sessionPlural'),
                    format: formatLabel
                  })
                : t('common.sharedImport.alreadyImportedMsg'),
            confirmText: t('common.actions.continue')
          });
          if (!result.emptyFile) onDataChanged();
        } else {
          setModalConfig({
            isOpen: true,
            type: 'danger',
            title: t('common.sharedImport.invalidCsvTitle'),
            message: t('body.progress.importInvalidCsvMsg'),
            confirmText: t('common.actions.gotIt')
          });
        }
        return;
      }

      const ok = AgonStorageService.importDataJSON(content);
      if (ok) {
        setModalConfig({
          isOpen: true,
          type: 'success',
          title: t('common.sharedImport.restoredTitle'),
          message: t('body.progress.importRestoredMsg'),
          confirmText: t('common.actions.continue')
        });
        onDataChanged();
      } else {
        setModalConfig({
          isOpen: true,
          type: 'danger',
          title: t('common.sharedImport.invalidJsonTitle'),
          message: t('body.progress.importInvalidJsonMsg'),
          confirmText: t('common.actions.gotIt')
        });
      }
    };

    if (typeof file.text === 'function') {
      void file.text().then(processContent);
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (content) processContent(content);
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const currentChartData = chartView === 'daily'
    ? volumeMetrics.recentDailyTrends.map(d => ({ label: d.label, val: d.volumeKg }))
    : chartView === 'weekly'
      ? volumeMetrics.recentWeeklyTrends.map(w => ({ label: w.weekLabel, val: w.volumeKg }))
      : volumeMetrics.recentMonthlyTrends.map(m => ({ label: m.monthLabel, val: m.volumeKg }));

  const maxChartVal = Math.max(...currentChartData.map(d => d.val), 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* 1. Cabeçalho & Resumo Geral de Volume */}
      <section>
        <h1 className="page-title">{t('body.progress.title')}</h1>
        <p className="page-subtitle" style={{ marginBottom: '20px' }}>
          {t('body.progress.subtitle')}
        </p>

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

          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              {t('body.progress.weekLabel')}
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {formatNumber(volumeMetrics.weeklyVolumeKg)} kg
            </span>
          </div>

          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              {t('body.progress.monthLabel')}
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {formatNumber(volumeMetrics.monthlyVolumeKg)} kg
            </span>
          </div>
        </div>
      </section>

      {/* 2. Gráfico Minimalista de Volume */}
      <section className="surface-block">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 800 }}>
              {t('body.progress.volumeMoved')}
            </h3>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              {t('body.progress.allTimeTotal', { volume: formatNumber(volumeMetrics.totalAllTimeVolumeKg) })}
            </span>
          </div>

          <div className="segmented-control" style={{ backgroundColor: 'var(--bg-primary)' }}>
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

        <div style={{ height: '148px', display: 'flex', alignItems: 'flex-end', gap: '10px', padding: '12px 4px 0' }}>
          {currentChartData.map((bar, bIdx) => {
            const heightPercent = bar.val > 0 ? Math.max(10, (bar.val / maxChartVal) * 100) : 4;
            return (
              <div
                key={bIdx}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  height: '100%',
                  justifyContent: 'flex-end',
                  gap: '6px'
                }}
              >
                <span className="tabular-nums" style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {bar.val >= 1000 ? `${(bar.val / 1000).toFixed(1)}t` : bar.val > 0 ? `${bar.val}` : ''}
                </span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: '38px',
                    height: `${heightPercent}%`,
                    backgroundColor: bar.val > 0 ? 'var(--accent-primary)' : 'var(--divider)',
                    borderRadius: '6px 6px 2px 2px',
                    transition: 'height 0.25s ease'
                  }}
                />
                <span className="tabular-nums" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, whiteSpace: 'nowrap' }}>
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

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '0.95rem' }}>
                        {formatNumber(s.totalVolumeKg)} kg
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

      {/* 4. Preferências (Idioma) */}
      <section className="surface-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <span className="section-label" style={{ marginBottom: '4px' }}>
            {t('body.progress.preferencesSection')}
          </span>
          <strong style={{ fontSize: '0.95rem', display: 'block' }}>{t('body.progress.languageTitle')}</strong>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            {t('body.progress.languageDesc')}
          </span>
        </div>

        <div className="segmented-control" style={{ backgroundColor: 'var(--bg-primary)' }} role="group" aria-label={t('body.progress.languageTitle')}>
          <button
            type="button"
            onClick={() => setLang('pt-BR')}
            className={`segmented-item ${lang === 'pt-BR' ? 'active' : ''}`}
          >
            Português (BR)
          </button>
          <button
            type="button"
            onClick={() => setLang('en-US')}
            className={`segmented-item ${lang === 'en-US' ? 'active' : ''}`}
          >
            English (US)
          </button>
        </div>
      </section>

      {/* 5. Backup & Conta */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <span className="section-label" style={{ marginBottom: 0 }}>
          {t('body.progress.dataAndAccount')}
        </span>

        {/* Exportar / Importar Backup e Planilha (Hevy / Agon) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <button type="button" onClick={() => setIsExportModalOpen(true)} className="btn-secondary">
            <Download size={16} />
            <span>{t('body.progress.exportBtn')}</span>
          </button>

          <label className="btn-secondary" style={{ cursor: 'pointer' }}>
            <Upload size={16} />
            <span>{t('body.progress.importBtn')}</span>
            <input type="file" accept=".json,.csv,text/csv,application/json" onChange={handleImportBackup} style={{ display: 'none' }} />
          </label>
        </div>

        {/* Conta, Logout e Exclusão de Conta (Obrigatório Google Play) */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          paddingTop: '16px',
          marginTop: '8px',
          borderTop: '1px solid var(--divider)'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px'
          }}>
            <div>
              <strong style={{ fontSize: '0.9rem', display: 'block' }}>{currentUser.name}</strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{currentUser.email}</span>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="btn-ghost"
              style={{ color: 'var(--accent-crimson)' }}
            >
              <LogOut size={16} />
              <span>{t('body.progress.signOutBtn')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setModalConfig({
                isOpen: true,
                type: 'danger',
                title: t('body.progress.deleteAccountTitle'),
                message: t('body.progress.deleteAccountMsg'),
                confirmText: t('body.progress.deleteAccountConfirm'),
                cancelText: t('common.actions.cancel'),
                onConfirm: () => {
                  void AgonStorageService.deleteCurrentAccountAsync().then(() => {
                    onLogout();
                  });
                }
              });
            }}
            className="btn-secondary"
            style={{
              width: '100%',
              color: 'var(--accent-crimson)',
              borderColor: 'rgba(239, 68, 68, 0.35)'
            }}
          >
            <Trash2 size={15} />
            <span>{t('body.progress.deleteAccountBtn')}</span>
          </button>
        </div>
      </section>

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
        onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
