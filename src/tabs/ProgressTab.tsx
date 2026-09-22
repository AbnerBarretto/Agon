import React, { useState, useEffect } from 'react';
import { AgonStorageService, formatDateKey } from '../services/storage';
import { SupabaseSyncService, type SyncStatus } from '../services/supabaseSyncService';
import type { UserProfile } from '../types';
import { maskEmail } from '../utils/maskUtils';
import { 
  TrendingUp, 
  Flame,
  Shield,
  Scale, 
  Calendar, 
  Download, 
  Upload, 
  LogOut, 
  ChevronDown, 
  ChevronUp,
  Cloud,
  ShieldCheck
} from 'lucide-react';
import { AgonConfirmModal, type AgonModalState } from '../components/AgonConfirmModal';

interface ProgressTabProps {
  currentUser: UserProfile;
  onLogout: () => void;
  onDataChanged: () => void;
}

export const ProgressTab: React.FC<ProgressTabProps> = ({ currentUser, onLogout, onDataChanged }) => {
  const volumeMetrics = AgonStorageService.getVolumeMetrics();
  const streakStatus = AgonStorageService.getStreakStatus();
  const sessions = AgonStorageService.getWorkoutSessions();
  const bodyweightLogs = AgonStorageService.getBodyweightLogs();

  // Comutador de gráfico (diário, semanal, mensal)
  const [chartView, setChartView] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  // Status de sincronização na nuvem
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => SupabaseSyncService.getSyncStatus());
  useEffect(() => {
    return SupabaseSyncService.onSyncStatusChange(setSyncStatus);
  }, []);

  // Registro de peso corporal
  const [quickWeightInput, setQuickWeightInput] = useState('');
  const [weightSaveSuccess, setWeightSaveSuccess] = useState(false);

  // Sessão expandida
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  // Modal customizado para avisos e confirmações elegantes
  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  const handleSaveBodyweight = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(quickWeightInput.replace(',', '.'));
    if (!isNaN(val) && val > 0) {
      AgonStorageService.logBodyweight(val, formatDateKey());
      setQuickWeightInput('');
      setWeightSaveSuccess(true);
      setTimeout(() => setWeightSaveSuccess(false), 3000);
      onDataChanged();
    }
  };

  const handleExportBackup = () => {
    const jsonStr = AgonStorageService.exportDataJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agon_backup_${formatDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const ok = AgonStorageService.importDataJSON(content);
        if (ok) {
          setModalConfig({
            isOpen: true,
            type: 'success',
            title: 'Backup Restaurado!',
            message: 'Seus treinos, rotinas e histórico foram importados com sucesso.',
            confirmText: 'Continuar'
          });
          onDataChanged();
        } else {
          setModalConfig({
            isOpen: true,
            type: 'danger',
            title: 'Erro na Importação',
            message: 'O formato do arquivo de backup selecionado é inválido.',
            confirmText: 'Entendido'
          });
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Dados do gráfico
  const currentChartData = chartView === 'daily'
    ? volumeMetrics.recentDailyTrends.map(d => ({ label: d.label, val: d.volumeKg }))
    : chartView === 'weekly'
      ? volumeMetrics.recentWeeklyTrends.map(w => ({ label: w.weekLabel, val: w.volumeKg }))
      : volumeMetrics.recentMonthlyTrends.map(m => ({ label: m.monthLabel, val: m.volumeKg }));

  const maxChartVal = Math.max(...currentChartData.map(d => d.val), 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 1. STATUS DE GAMIFICAÇÃO & STREAK (Cards Padronizados GymTrack) */}
      <div className="workout-routine-card" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#232733', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Flame size={20} color="var(--accent-lime)" />
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>
                Gamificação & Streak
              </span>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800, color: '#FFFFFF' }}>
                {streakStatus.currentStreakDays} {streakStatus.currentStreakDays === 1 ? 'dia' : 'dias'} consecutivos
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#101217', padding: '6px 12px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
            <Shield size={16} color={streakStatus.shieldsRemaining > 0 ? 'var(--accent-lime)' : '#FF334B'} />
            <span style={{ fontSize: '0.78rem', color: streakStatus.shieldsRemaining > 0 ? 'var(--accent-lime)' : '#FF334B', fontWeight: 700 }}>
              {streakStatus.shieldsRemaining}/2 folgas
            </span>
          </div>
        </div>
      </div>

      {/* 2. VOLUME DE CARGAS (3 COLUNAS ESTILO ANEXO 1) */}
      <div className="workout-routine-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '12px', padding: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <TrendingUp size={18} color="var(--accent-blue)" />
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 800, color: '#FFFFFF' }}>
            Volume Total de Cargas
          </h3>
        </div>

        <div className="weekly-stats-grid" style={{ marginTop: '4px' }}>
          {/* Diário */}
          <div className="weekly-stat-col">
            <span className="weekly-stat-label">Hoje:</span>
            <span className="weekly-stat-value" style={{ fontSize: '1.15rem' }}>
              {volumeMetrics.dailyVolumeKg.toLocaleString('pt-BR')}kg
            </span>
          </div>

          {/* Semanal */}
          <div className="weekly-stat-col">
            <span className="weekly-stat-label">Esta Semana:</span>
            <span className="weekly-stat-value" style={{ fontSize: '1.15rem', color: 'var(--accent-blue)' }}>
              {volumeMetrics.weeklyVolumeKg.toLocaleString('pt-BR')}kg
            </span>
          </div>

          {/* Mensal */}
          <div className="weekly-stat-col">
            <span className="weekly-stat-label">Este Mês:</span>
            <span className="weekly-stat-value" style={{ fontSize: '1.15rem' }}>
              {volumeMetrics.monthlyVolumeKg.toLocaleString('pt-BR')}kg
            </span>
          </div>
        </div>
      </div>

      {/* 3. GRÁFICO DE EVOLUÇÃO DE CARGAS */}
      <div className="workout-routine-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '12px', padding: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            Evolução de Tonelagem
          </span>

          <div style={{ display: 'flex', backgroundColor: '#101217', padding: '2px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
            {(['daily', 'weekly', 'monthly'] as const).map(v => (
              <button
                key={v}
                onClick={() => setChartView(v)}
                style={{
                  backgroundColor: chartView === v ? 'var(--accent-blue)' : 'transparent',
                  color: chartView === v ? '#FFFFFF' : 'var(--text-secondary)',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '4px 8px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {v === 'daily' ? 'Diário' : v === 'weekly' ? 'Semanal' : 'Mensal'}
              </button>
            ))}
          </div>
        </div>

        {/* Barras em SVG */}
        <div style={{ height: '140px', display: 'flex', alignItems: 'flex-end', gap: '8px', padding: '12px 4px 0' }}>
          {currentChartData.map((bar, bIdx) => {
            const heightPercent = Math.max(6, (bar.val / maxChartVal) * 100);
            return (
              <div key={bIdx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: '6px' }}>
                <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>
                  {bar.val > 0 ? `${Math.round(bar.val / 1000)}k` : '0'}
                </span>
                <div
                  style={{
                    width: '100%',
                    height: `${heightPercent}%`,
                    backgroundColor: bar.val > 0 ? 'var(--accent-blue)' : '#232733',
                    borderRadius: '4px 4px 2px 2px',
                    transition: 'height 0.3s ease'
                  }}
                />
                <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {bar.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. PESAGEM CORPORAL (Weigh-in) */}
      <div className="workout-routine-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '12px', padding: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Scale size={18} color="var(--accent-blue)" />
          <div>
            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.98rem', fontWeight: 800, color: '#FFFFFF' }}>
              Peso Corporal na Balança
            </h4>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              {bodyweightLogs.length > 0 
                ? `Último registro: ${bodyweightLogs[bodyweightLogs.length - 1].weightKg} kg` 
                : 'Nenhum peso registrado ainda'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSaveBodyweight} style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            placeholder="Registrar peso de hoje (kg)..."
            value={quickWeightInput}
            onChange={(e) => setQuickWeightInput(e.target.value)}
            className="agon-input"
            style={{ flex: 1, padding: '10px 14px', fontSize: '0.88rem' }}
          />
          <button type="submit" className="btn-primary" style={{ width: 'auto', padding: '10px 18px', fontSize: '0.85rem' }}>
            Salvar
          </button>
        </form>

        {weightSaveSuccess && (
          <span style={{ fontSize: '0.75rem', color: 'var(--accent-lime)', fontWeight: 600 }}>
            ✓ Peso salvo no histórico com sucesso!
          </span>
        )}
      </div>

      {/* 5. HISTÓRICO DE SESSÕES */}
      <div className="workout-routine-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '12px', padding: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Calendar size={18} color="var(--accent-blue)" />
          <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.98rem', fontWeight: 800, color: '#FFFFFF' }}>
            Histórico de Treinos ({sessions.length})
          </h4>
        </div>

        {sessions.length === 0 ? (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', textAlign: 'center', padding: '12px 0' }}>
            Nenhum treino finalizado ainda. Inicie um treino na aba Treino!
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {sessions.slice(0, 10).map((s) => {
              const isExpanded = expandedSessionId === s.id;
              return (
                <div key={s.id} style={{ backgroundColor: '#101217', borderRadius: '10px', border: '1px solid var(--border-subtle)', padding: '12px' }}>
                  <div 
                    onClick={() => setExpandedSessionId(isExpanded ? null : s.id)}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                  >
                    <div>
                      <h5 style={{ fontFamily: 'var(--font-display)', fontSize: '0.92rem', fontWeight: 800, color: '#FFFFFF' }}>
                        {s.dayName}
                      </h5>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                        {s.date.split('-').reverse().join('/')} • {Math.round(s.durationSeconds / 60)} min
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', fontWeight: 800, color: 'var(--accent-blue)' }}>
                        {s.totalVolumeKg.toLocaleString('pt-BR')} kg
                      </span>
                      {isExpanded ? <ChevronUp size={16} color="var(--text-secondary)" /> : <ChevronDown size={16} color="var(--text-secondary)" />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      {s.exercises.map((ex, exIdx) => {
                        const completed = ex.sets.filter(st => st.completed);
                        return (
                          <div key={exIdx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            <span>{ex.exerciseName}</span>
                            <span style={{ fontWeight: 600 }}>{completed.length} séries</span>
                          </div>
                        );
                      })}
                      {s.notes && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--accent-lime)', fontStyle: 'italic', marginTop: '4px' }}>
                          "{s.notes}"
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 6. PERFIL DO USUÁRIO & BACKUP */}
      <div className="workout-routine-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '14px', padding: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
                {currentUser.name}
              </h4>
              <span 
                style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '4px', 
                  background: 'rgba(79, 134, 247, 0.12)', 
                  border: '1px solid rgba(79, 134, 247, 0.3)', 
                  color: '#4F86F7', 
                  fontSize: '0.68rem', 
                  fontWeight: 700, 
                  padding: '2px 6px', 
                  borderRadius: '6px' 
                }}
                title="Proteção de privacidade ativa"
              >
                <ShieldCheck size={11} />
                DTO Seguro
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }} title="E-mail protegido com máscara de privacidade">
                {maskEmail(currentUser.email, { style: 'ellipsis' })}
              </span>

              <span style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '4px', 
                fontSize: '0.72rem', 
                color: syncStatus === 'synced' ? '#10B981' : syncStatus === 'saving' ? '#F59E0B' : syncStatus === 'error' ? '#EF4444' : '#94A3B8' 
              }}>
                <Cloud size={12} />
                {syncStatus === 'synced' ? 'Nuvem sincronizada' : syncStatus === 'saving' ? 'Salvando...' : syncStatus === 'offline' ? 'Offline' : syncStatus === 'error' ? 'Falha na nuvem' : 'Autosave ativo'}
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              setModalConfig({
                isOpen: true,
                type: 'warning',
                title: 'Encerrar Sessão?',
                message: 'Deseja realmente sair da sua conta?',
                confirmText: 'Sair',
                cancelText: 'Permanecer',
                onConfirm: onLogout
              });
            }}
            style={{
              background: '#232733',
              border: '1px solid var(--border-medium)',
              color: '#FF667B',
              borderRadius: '8px',
              padding: '6px 12px',
              fontSize: '0.75rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer'
            }}
          >
            <LogOut size={14} />
            Sair
          </button>
        </div>

        {/* Backup de Dados */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handleExportBackup}
            className="btn-outline-create"
            style={{ flex: 1, padding: '10px', fontSize: '0.78rem' }}
          >
            <Download size={14} />
            Exportar Backup
          </button>

          <label
            className="btn-outline-create"
            style={{ flex: 1, padding: '10px', fontSize: '0.78rem', cursor: 'pointer', textAlign: 'center' }}
          >
            <Upload size={14} />
            Importar Backup
            <input
              type="file"
              accept=".json"
              onChange={handleImportBackup}
              style={{ display: 'none' }}
            />
          </label>
        </div>
      </div>

      {/* Modal de Confirmações e Avisos Estilizado */}
      <AgonConfirmModal
        modal={modalConfig}
        onClose={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
