import { useState, type ChangeEvent } from 'react';
import { AgonStorageService, formatDateKey, type ThemeMode } from '../services/storage';
import type { AgonModalState } from '../components/AgonConfirmModal';
import { useHistoryLayer } from '../utils/historyStack';
import { exportTextFile } from '../utils/nativeBridge';
import { useI18n } from '../i18n';

export type ProgressChartView = 'daily' | 'weekly' | 'monthly';

interface UseProgressViewModelParams {
  theme?: ThemeMode;
  onChangeTheme?: (theme: ThemeMode) => void;
  onLogout: () => void;
  onDataChanged: () => void;
}

/**
 * MVVM ViewModel hook for ProgressTab (ADR-001):
 * encapsulates storage reads, chart data projection, export/import workflows,
 * on-demand exercise translation, and confirmation modal state.
 */
export function useProgressViewModel({
  theme,
  onChangeTheme,
  onLogout,
  onDataChanged
}: UseProgressViewModelParams) {
  const { lang, t, formatNumber } = useI18n();
  const volumeMetrics = AgonStorageService.getVolumeMetrics();
  const streakStatus = AgonStorageService.getStreakStatus(lang);
  const sessions = AgonStorageService.getWorkoutSessions();

  const [chartView, setChartView] = useState<ProgressChartView>('daily');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [localTheme, setLocalTheme] = useState<ThemeMode>(() => AgonStorageService.getTheme());
  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  useHistoryLayer(isExportModalOpen, () => setIsExportModalOpen(false), 'export-options-modal');

  const activeTheme = theme ?? localTheme;
  const handleChangeTheme = (next: ThemeMode) => {
    if (onChangeTheme) {
      onChangeTheme(next);
    } else {
      AgonStorageService.setTheme(next);
      setLocalTheme(next);
    }
  };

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

  const handleShowInfoModal = (title: string, message: string) => {
    setModalConfig({
      isOpen: true,
      type: 'info',
      title,
      message,
      confirmText: t('common.actions.gotIt')
    });
  };

  const handleImportBackup = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isCsv = file.name.toLowerCase().endsWith('.csv') || file.type.includes('csv');

    const processContent = (content: string) => {
      const trimmed = content.trim();
      if (isCsv || (!trimmed.startsWith('{') && !trimmed.startsWith('['))) {
        const result = AgonStorageService.importDataCSV(content);
        if (result.ok) {
          const formatLabel = result.format === 'hevy' ? 'Hevy' : 'Agon';
          const baseMsg = result.emptyFile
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
              : t('common.sharedImport.alreadyImportedMsg');

          const extras: string[] = [];
          if (result.createdRoutineDays && result.createdRoutineDays > 0) {
            extras.push(
              `${result.createdRoutineDays} ${
                result.createdRoutineDays === 1 ? 'dia de rotina' : 'dias de rotina'
              }`
            );
          }
          if (result.addedExercisesCount && result.addedExercisesCount > 0) {
            extras.push(
              `${result.addedExercisesCount} ${
                result.addedExercisesCount === 1 ? 'exercício novo' : 'exercícios novos'
              }`
            );
          }
          if (result.currentStreakDays && result.currentStreakDays > 0 && result.importedCount > 0) {
            extras.push(
              `${t('body.progress.streakLabel')}: ${result.currentStreakDays} ${
                result.currentStreakDays === 1 ? t('workout.daySingular') : t('workout.dayPlural')
              }`
            );
          }

          setModalConfig({
            isOpen: true,
            type: result.emptyFile ? 'info' : 'success',
            title: result.emptyFile
              ? t('common.sharedImport.emptyTitle')
              : t('common.sharedImport.importedTitle'),
            message: extras.length > 0 ? `${baseMsg} (${extras.join(' • ')})` : baseMsg,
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

  const handleRequestDeleteAccount = () => {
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
  };

  const handleTranslateExercises = () => {
    const res = AgonStorageService.translateImportedExercisesToCurrentLanguage();
    const hasChanges = res.updatedExercisesCount > 0;
    handleShowInfoModal(
      t('body.progress.translateExercisesDoneTitle'),
      hasChanges
        ? t('body.progress.translateExercisesDoneMsg', {
            exercises: res.updatedExercisesCount,
            sessions: res.updatedSessionsCount,
            routines: res.updatedRoutinesCount
          })
        : t('body.progress.translateExercisesNoneMsg')
    );
    if (hasChanges) onDataChanged();
  };

  const currentChartData =
    chartView === 'daily'
      ? volumeMetrics.recentDailyTrends.map((d) => ({ label: d.label, val: d.volumeKg }))
      : chartView === 'weekly'
        ? volumeMetrics.recentWeeklyTrends.map((w) => ({ label: w.weekLabel, val: w.volumeKg }))
        : volumeMetrics.recentMonthlyTrends.map((m) => ({ label: m.monthLabel, val: m.volumeKg }));

  const maxChartVal = Math.max(...currentChartData.map((d) => d.val), 100);

  return {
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
    closeModal: () => setModalConfig((prev) => ({ ...prev, isOpen: false })),
    handleExportJson,
    handleExportAgonCsv,
    handleExportHevyCsv,
    handleImportBackup,
    handleRequestDeleteAccount,
    handleShowInfoModal,
    handleTranslateExercises
  };
}
