import React, { useState } from 'react';
import { AgonStorageService, formatDateKey } from '../services/storage';
import { MuscleMap2D } from '../components/MuscleMap2D';
import { Check } from 'lucide-react';
import { useI18n } from '../i18n';

interface MuscleMapTabProps {
  onDataChanged?: () => void;
}

export const MuscleMapTab: React.FC<MuscleMapTabProps> = ({ onDataChanged }) => {
  const { lang, t } = useI18n();
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('week');
  const fatigueData = AgonStorageService.getMuscleFatigueMap(period);
  const bodyweightLogs = AgonStorageService.getBodyweightLogs();

  const [quickWeightInput, setQuickWeightInput] = useState('');
  const [weightSaved, setWeightSaved] = useState(false);

  const muscleValues = Object.values(fatigueData);
  const trainedMuscles = muscleValues.filter((data) => data.totalSets > 0);
  const totalSetsInPeriod = trainedMuscles.reduce((sum, d) => sum + d.totalSets, 0);

  const latestWeight = bodyweightLogs.length > 0 ? bodyweightLogs[bodyweightLogs.length - 1] : null;
  const previousWeight = bodyweightLogs.length > 1 ? bodyweightLogs[bodyweightLogs.length - 2] : null;
  const weightDelta = latestWeight && previousWeight
    ? +(latestWeight.weightKg - previousWeight.weightKg).toFixed(1)
    : null;

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(quickWeightInput.replace(',', '.'));
    if (!isNaN(val) && val > 0) {
      AgonStorageService.logBodyweight(val, formatDateKey());
      setQuickWeightInput('');
      setWeightSaved(true);
      setTimeout(() => setWeightSaved(false), 2500);
      if (onDataChanged) onDataChanged();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* 1. Cabeçalho & Seletor de Período */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
          <div>
            <h1 className="page-title">{t('body.title')}</h1>
            <p className="page-subtitle">{t('body.subtitle')}</p>
          </div>

          <div className="segmented-control">
            {(['today', 'week', 'month'] as const).map(p => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`segmented-item ${period === p ? 'active' : ''}`}
              >
                {p === 'today' ? t('body.periodToday') : p === 'week' ? t('body.periodWeek') : t('body.periodMonth')}
              </button>
            ))}
          </div>
        </div>

        {/* Resumo Direto */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '12px',
          paddingTop: '16px',
          borderTop: '1px solid var(--divider)',
          textAlign: 'center'
        }}>
          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              {t('body.musclesMetric')}
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {trainedMuscles.length}/16
            </span>
          </div>

          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              {t('body.setsMetric')}
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {totalSetsInPeriod}
            </span>
          </div>

          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              {t('body.weightMetric')}
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {latestWeight ? `${latestWeight.weightKg} kg` : '—'}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Mapa Muscular 2D Interativo */}
      <MuscleMap2D
        fatigueData={fatigueData}
        period={period}
        onPeriodChange={setPeriod}
      />

      {/* 3. Registro Rápido de Peso Corporal */}
      <section className="surface-block">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '12px' }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 800 }}>
              {t('body.bodyweightTitle')}
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {latestWeight
                ? `${t('body.lastWeighIn', {
                    weight: latestWeight.weightKg,
                    date: lang === 'en-US'
                      ? latestWeight.date
                      : latestWeight.date.split('-').reverse().join('/')
                  })}${weightDelta !== null ? ` • ${weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg` : ''}`
                : t('body.bodyweightEmptyHint')}
            </span>
          </div>
        </div>

        <form onSubmit={handleSaveWeight} style={{ display: 'flex', gap: '10px' }}>
          <input
            type="text"
            inputMode="decimal"
            placeholder={t('body.bodyweightPlaceholder')}
            value={quickWeightInput}
            onChange={(e) => setQuickWeightInput(e.target.value)}
            className="agon-input"
            style={{ flex: 1, backgroundColor: 'var(--bg-primary)' }}
          />
          <button
            type="submit"
            className="btn-primary"
            style={{ width: 'auto', padding: '12px 20px' }}
          >
            {weightSaved ? <Check size={18} /> : t('body.registerBtn')}
          </button>
        </form>
      </section>
    </div>
  );
};
