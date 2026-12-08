import React, { useState } from 'react';
import { AgonStorageService, formatDateKey, type ThemeMode } from '../services/storage';
import { AgonCloudSync, getSupabaseConfig, saveSupabaseConfig } from '../services/supabaseClient';
import type { UserProfile } from '../types';
import { 
  Download, 
  Upload, 
  LogOut, 
  ChevronDown, 
  ChevronUp,
  Sun,
  Moon,
  Database,
  Check,
  RefreshCw
} from 'lucide-react';
import { AgonConfirmModal, type AgonModalState } from '../components/AgonConfirmModal';

interface ProgressTabProps {
  currentUser: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogout: () => void;
  onDataChanged: () => void;
}

export const ProgressTab: React.FC<ProgressTabProps> = ({
  currentUser,
  theme,
  onToggleTheme,
  onLogout,
  onDataChanged
}) => {
  const volumeMetrics = AgonStorageService.getVolumeMetrics();
  const streakStatus = AgonStorageService.getStreakStatus();
  const sessions = AgonStorageService.getWorkoutSessions();

  const [chartView, setChartView] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  // Configuração do Supabase na UI
  const existingCloud = getSupabaseConfig();
  const [isCloudFormOpen, setIsCloudFormOpen] = useState(false);
  const [supabaseUrl, setSupabaseUrl] = useState(existingCloud?.url || '');
  const [supabaseKey, setSupabaseKey] = useState(existingCloud?.anonKey || '');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  const handleSaveCloudConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseUrl.trim() || !supabaseKey.trim()) {
      saveSupabaseConfig(null);
      setSyncMessage('Conexão remota removida. Operando em banco IndexedDB local.');
      setIsCloudFormOpen(false);
      return;
    }

    saveSupabaseConfig({ url: supabaseUrl.trim(), anonKey: supabaseKey.trim() });
    setIsSyncing(true);
    const ok = await AgonStorageService.syncAllToCloud();
    setIsSyncing(false);
    setIsCloudFormOpen(false);
    setSyncMessage(ok ? 'Sincronizado com Supabase com sucesso.' : 'Chaves salvas. Verifique se as tabelas foram criadas com supabase/schema.sql.');
    setTimeout(() => setSyncMessage(null), 5000);
  };

  const handleManualCloudSync = async () => {
    setIsSyncing(true);
    const ok = await AgonStorageService.syncAllToCloud();
    await AgonStorageService.hydrateFromDatabase(onDataChanged);
    setIsSyncing(false);
    setSyncMessage(ok ? 'Dados sincronizados com a nuvem.' : 'Não foi possível conectar ao Supabase no momento.');
    setTimeout(() => setSyncMessage(null), 4000);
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
            title: 'Dados restaurados',
            message: 'Suas rotinas, histórico e registros foram importados para o banco de dados.',
            confirmText: 'Continuar'
          });
          onDataChanged();
        } else {
          setModalConfig({
            isOpen: true,
            type: 'danger',
            title: 'Arquivo inválido',
            message: 'Não foi possível ler o arquivo selecionado.',
            confirmText: 'Entendi'
          });
        }
      }
    };
    reader.readAsText(file);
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
        <h1 className="page-title">Evolução</h1>
        <p className="page-subtitle" style={{ marginBottom: '20px' }}>
          Histórico de cargas, consistência e configurações da conta
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '12px',
          paddingTop: '16px',
          borderTop: '1px solid var(--divider)'
        }}>
          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>
              Sequência atual
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {streakStatus.currentStreakDays} {streakStatus.currentStreakDays === 1 ? 'dia' : 'dias'}
            </span>
          </div>

          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>
              Volume na semana
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {volumeMetrics.weeklyVolumeKg.toLocaleString('pt-BR')} kg
            </span>
          </div>

          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>
              Volume no mês
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {volumeMetrics.monthlyVolumeKg.toLocaleString('pt-BR')} kg
            </span>
          </div>
        </div>
      </section>

      {/* 2. Gráfico Minimalista de Volume */}
      <section className="surface-block">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 800 }}>
              Volume movimentado
            </h3>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              Total acumulado: {volumeMetrics.totalAllTimeVolumeKg.toLocaleString('pt-BR')} kg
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
                {v === 'daily' ? '7 dias' : v === 'weekly' ? 'Semanas' : 'Meses'}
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
          Histórico de sessões ({sessions.length})
        </span>

        {sessions.length === 0 ? (
          <div className="surface-block" style={{ textAlign: 'center', padding: '28px 20px' }}>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Suas sessões finalizadas aparecerão aqui com todas as cargas e séries registradas.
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
                        {s.totalVolumeKg.toLocaleString('pt-BR')} kg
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
                          Nota: {s.notes}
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

      {/* 4. Aparência, Banco de Dados & Conta */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <span className="section-label" style={{ marginBottom: 0 }}>
          Preferências e banco de dados
        </span>

        {/* Alternador de Tema */}
        <div className="surface-row interactive" onClick={onToggleTheme}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {theme === 'light' ? <Sun size={19} /> : <Moon size={19} />}
            <div>
              <strong style={{ fontSize: '0.92rem', display: 'block' }}>Tema da interface</strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {theme === 'light' ? 'Modo Claro ativo (Preto no Branco)' : 'Modo Escuro ativo (Branco no Preto)'}
              </span>
            </div>
          </div>
          <span className="badge badge-active">
            Alternar
          </span>
        </div>

        {/* Status do Banco de Dados (IndexedDB + Supabase Cloud) */}
        <div className="surface-block" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Database size={19} />
              <div>
                <strong style={{ fontSize: '0.92rem', display: 'block' }}>
                  Banco de Dados Persistente
                </strong>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {AgonCloudSync.isConfigured()
                    ? 'IndexedDB Local + Nuvem Supabase Conectada'
                    : 'IndexedDB Nativo Ativo (Conectar Supabase opcional)'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              {AgonCloudSync.isConfigured() && (
                <button
                  type="button"
                  onClick={handleManualCloudSync}
                  disabled={isSyncing}
                  className="icon-btn"
                  style={{ backgroundColor: 'var(--bg-primary)', width: '34px', height: '34px' }}
                  title="Sincronizar agora"
                >
                  <RefreshCw size={15} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsCloudFormOpen(!isCloudFormOpen)}
                className="btn-secondary"
                style={{ padding: '7px 12px', fontSize: '0.78rem', backgroundColor: 'var(--bg-primary)' }}
              >
                {isCloudFormOpen ? 'Fechar' : 'Configurar'}
              </button>
            </div>
          </div>

          {syncMessage && (
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Check size={14} />
              <span>{syncMessage}</span>
            </div>
          )}

          {isCloudFormOpen && (
            <form onSubmit={handleSaveCloudConfig} style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--divider)' }}>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Insira a URL e a Anon Key do seu projeto Supabase (ou defina no arquivo <code>.env</code>). O script das tabelas está em <code>supabase/schema.sql</code>.
              </p>
              <input
                type="url"
                placeholder="https://seu-projeto.supabase.co"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                className="agon-input"
                style={{ backgroundColor: 'var(--bg-primary)', fontSize: '0.85rem' }}
              />
              <input
                type="password"
                placeholder="Supabase Anon Public Key"
                value={supabaseKey}
                onChange={(e) => setSupabaseKey(e.target.value)}
                className="agon-input"
                style={{ backgroundColor: 'var(--bg-primary)', fontSize: '0.85rem' }}
              />
              <button type="submit" className="btn-primary" style={{ padding: '11px', fontSize: '0.86rem' }}>
                {isSyncing ? 'Sincronizando...' : 'Salvar e sincronizar'}
              </button>
            </form>
          )}
        </div>

        {/* Exportar / Importar Backup */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <button type="button" onClick={handleExportBackup} className="btn-secondary">
            <Download size={16} />
            <span>Exportar dados</span>
          </button>

          <label className="btn-secondary" style={{ cursor: 'pointer' }}>
            <Upload size={16} />
            <span>Importar dados</span>
            <input type="file" accept=".json" onChange={handleImportBackup} style={{ display: 'none' }} />
          </label>
        </div>

        {/* Conta e Logout */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: '16px',
          marginTop: '8px',
          borderTop: '1px solid var(--divider)'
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
            <span>Sair da conta</span>
          </button>
        </div>
      </section>

      <AgonConfirmModal
        modal={modalConfig}
        onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
