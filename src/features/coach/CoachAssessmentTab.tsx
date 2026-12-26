import React, { useMemo, useState } from 'react';
import { Calculator, Check, Plus, Scale, X } from 'lucide-react';
import {
  ACTIVITY_LEVEL_LABELS,
  buildPhysicalAssessment,
  computeAssessmentDelta,
  type ActivityLevel,
  type BiologicalSex,
  type PhysicalAssessment,
  type SkinfoldProtocol
} from '../../services/assessmentEngine';
import { formatDateKey } from '../../services/dateUtils';

interface CoachAssessmentTabProps {
  studentName: string;
  assessments: PhysicalAssessment[];
  onAddAssessment: (assessment: PhysicalAssessment) => void;
}

function formatDatePtBr(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function formatSignedDelta(value: number, unit: string): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toLocaleString('pt-BR')} ${unit}`;
}

export const CoachAssessmentTab: React.FC<CoachAssessmentTabProps> = ({
  studentName,
  assessments,
  onAddAssessment
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [sex, setSex] = useState<BiologicalSex>('male');
  const [age, setAge] = useState('26');
  const [weightKg, setWeightKg] = useState('78');
  const [heightCm, setHeightCm] = useState('178');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [protocol, setProtocol] = useState<SkinfoldProtocol>('pollock3');
  const [chest, setChest] = useState('10');
  const [midaxillary, setMidaxillary] = useState('11');
  const [triceps, setTriceps] = useState('12');
  const [subscapular, setSubscapular] = useState('13');
  const [abdomen, setAbdomen] = useState('18');
  const [suprailiac, setSuprailiac] = useState('14');
  const [thigh, setThigh] = useState('15');
  const [notes, setNotes] = useState('');

  const sorted = useMemo(
    () => [...assessments].sort((a, b) => b.date.localeCompare(a.date)),
    [assessments]
  );
  const latest = sorted[0] || null;
  const previous = sorted[1] || null;
  const delta = useMemo(
    () => (latest ? computeAssessmentDelta(latest, previous) : null),
    [latest, previous]
  );

  const previewAssessment = useMemo(() => {
    return buildPhysicalAssessment(
      {
        date: formatDateKey(new Date()),
        sex,
        age: Number(age) || 0,
        weightKg: Number(weightKg) || 0,
        heightCm: Number(heightCm) || 0,
        activityLevel,
        protocol,
        skinfolds: {
          chest: Number(chest) || 0,
          midaxillary: Number(midaxillary) || 0,
          triceps: Number(triceps) || 0,
          subscapular: Number(subscapular) || 0,
          abdomen: Number(abdomen) || 0,
          suprailiac: Number(suprailiac) || 0,
          thigh: Number(thigh) || 0
        },
        notes: notes.trim() || undefined
      },
      'preview'
    );
  }, [sex, age, weightKg, heightCm, activityLevel, protocol, chest, midaxillary, triceps, subscapular, abdomen, suprailiac, thigh, notes]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (previewAssessment.weightKg <= 0 || previewAssessment.heightCm <= 0 || previewAssessment.age <= 0) {
      return;
    }
    const created: PhysicalAssessment = {
      ...previewAssessment,
      id: `assess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    };
    onAddAssessment(created);
    setIsCreating(false);
    setNotes('');
  };

  return (
    <section className="coach-section-stack">
      <div className="coach-routine-summary-header">
        <div>
          <h2 className="coach-section-title coach-section-title--tight">
            Avaliação Física & Basal
          </h2>
          <p className="coach-muted-copy" style={{ marginTop: '4px' }}>
            TMB (Mifflin-St Jeor), Gasto Calórico Total e composição corporal por Pollock 3/7 dobras.
          </p>
        </div>

        <button
          type="button"
          className="coach-btn-cobalt"
          onClick={() => setIsCreating((prev) => !prev)}
        >
          {isCreating ? <X size={16} /> : <Plus size={16} />}
          <span>{isCreating ? 'Cancelar' : 'Nova avaliação'}</span>
        </button>
      </div>

      {/* Formulário de Nova Avaliação com cálculo ao vivo */}
      {isCreating && (
        <form className="coach-card coach-assessment-form" onSubmit={handleSubmit}>
          <div className="coach-assessment-grid">
            <div>
              <label htmlFor="assess-sex" className="coach-field-label">Sexo biológico</label>
              <select
                id="assess-sex"
                className="coach-input"
                value={sex}
                onChange={(e) => setSex(e.target.value as BiologicalSex)}
              >
                <option value="male">Masculino</option>
                <option value="female">Feminino</option>
              </select>
            </div>
            <div>
              <label htmlFor="assess-age" className="coach-field-label">Idade (anos)</label>
              <input
                id="assess-age"
                type="number"
                min={12}
                max={100}
                className="coach-input tabular-nums"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="assess-weight" className="coach-field-label">Peso (kg)</label>
              <input
                id="assess-weight"
                type="number"
                step="0.1"
                min={25}
                max={300}
                className="coach-input tabular-nums"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="assess-height" className="coach-field-label">Altura (cm)</label>
              <input
                id="assess-height"
                type="number"
                min={100}
                max={240}
                className="coach-input tabular-nums"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="coach-assessment-grid-2">
            <div>
              <label htmlFor="assess-activity" className="coach-field-label">Nível de atividade</label>
              <select
                id="assess-activity"
                className="coach-input"
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
              >
                {Object.entries(ACTIVITY_LEVEL_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="assess-protocol" className="coach-field-label">Protocolo de dobras (mm)</label>
              <select
                id="assess-protocol"
                className="coach-input"
                value={protocol}
                onChange={(e) => setProtocol(e.target.value as SkinfoldProtocol)}
              >
                <option value="pollock3">Pollock 3 dobras</option>
                <option value="pollock7">Pollock 7 dobras</option>
                <option value="none">Somente Basal / IMC (sem dobras)</option>
              </select>
            </div>
          </div>

          {protocol !== 'none' && (
            <div className="coach-skinfolds-box">
              <span className="coach-field-label" style={{ marginBottom: '10px' }}>
                Dobras cutâneas (mm) — {protocol === 'pollock3' ? 'Pollock 3 dobras' : 'Pollock 7 dobras'}
              </span>
              <div className="coach-assessment-grid">
                {(protocol === 'pollock7' || sex === 'male') && (
                  <div>
                    <label className="coach-field-label">Peitoral</label>
                    <input type="number" step="0.5" min={1} className="coach-input tabular-nums" value={chest} onChange={(e) => setChest(e.target.value)} />
                  </div>
                )}
                {(protocol === 'pollock7' || sex === 'male') && (
                  <div>
                    <label className="coach-field-label">Abdômen</label>
                    <input type="number" step="0.5" min={1} className="coach-input tabular-nums" value={abdomen} onChange={(e) => setAbdomen(e.target.value)} />
                  </div>
                )}
                {(protocol === 'pollock7' || sex === 'female') && (
                  <div>
                    <label className="coach-field-label">Tríceps</label>
                    <input type="number" step="0.5" min={1} className="coach-input tabular-nums" value={triceps} onChange={(e) => setTriceps(e.target.value)} />
                  </div>
                )}
                {(protocol === 'pollock7' || sex === 'female') && (
                  <div>
                    <label className="coach-field-label">Supra-ilíaca</label>
                    <input type="number" step="0.5" min={1} className="coach-input tabular-nums" value={suprailiac} onChange={(e) => setSuprailiac(e.target.value)} />
                  </div>
                )}
                <div>
                  <label className="coach-field-label">Coxa</label>
                  <input type="number" step="0.5" min={1} className="coach-input tabular-nums" value={thigh} onChange={(e) => setThigh(e.target.value)} />
                </div>
                {protocol === 'pollock7' && (
                  <>
                    <div>
                      <label className="coach-field-label">Axilar média</label>
                      <input type="number" step="0.5" min={1} className="coach-input tabular-nums" value={midaxillary} onChange={(e) => setMidaxillary(e.target.value)} />
                    </div>
                    <div>
                      <label className="coach-field-label">Subescapular</label>
                      <input type="number" step="0.5" min={1} className="coach-input tabular-nums" value={subscapular} onChange={(e) => setSubscapular(e.target.value)} />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Prévia calculada em tempo real */}
          <div className="coach-assessment-preview tabular-nums">
            <div>
              <span>TMB (Basal)</span>
              <strong>{previewAssessment.bmrKcal} kcal</strong>
            </div>
            <div>
              <span>GET (Diário)</span>
              <strong>{previewAssessment.tdeeKcal} kcal</strong>
            </div>
            <div>
              <span>IMC</span>
              <strong>{previewAssessment.bmi}</strong>
            </div>
            {previewAssessment.bodyFatPct !== undefined && (
              <>
                <div>
                  <span>% Gordura</span>
                  <strong>{previewAssessment.bodyFatPct}%</strong>
                </div>
                <div>
                  <span>Massa Magra</span>
                  <strong>{previewAssessment.leanMassKg} kg</strong>
                </div>
              </>
            )}
          </div>

          <div>
            <label htmlFor="assess-notes" className="coach-field-label">Observações (opcional)</label>
            <input
              id="assess-notes"
              type="text"
              className="coach-input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Avaliação em jejum matinal, boa evolução de massa magra"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" className="coach-btn-secondary" onClick={() => setIsCreating(false)}>
              Cancelar
            </button>
            <button type="submit" className="coach-btn-cobalt">
              <Check size={16} />
              <span>Salvar avaliação</span>
            </button>
          </div>
        </form>
      )}

      {/* Resumo Atual + Comparativo */}
      {!latest ? (
        <div className="coach-empty-state">
          <div className="coach-empty-icon" aria-hidden="true">
            <Calculator size={24} />
          </div>
          <h3>Nenhuma avaliação registrada</h3>
          <p>
            Registre a primeira avaliação de {studentName} para calcular TMB, GET e composição
            corporal por dobras cutâneas.
          </p>
          <button type="button" className="coach-btn-cobalt" onClick={() => setIsCreating(true)}>
            <Plus size={16} />
            <span>Nova avaliação</span>
          </button>
        </div>
      ) : (
        <>
          <div className="coach-kpi-grid">
            <div className="coach-card coach-rail-card">
              <span className="coach-rail-stat-label">Taxa Metabólica Basal</span>
              <strong className="coach-kpi-value tabular-nums">{latest.bmrKcal} kcal</strong>
              <span className="coach-muted-copy tabular-nums">
                GET estimado: {latest.tdeeKcal} kcal/dia
              </span>
            </div>

            <div className="coach-card coach-rail-card">
              <span className="coach-rail-stat-label">Peso • IMC</span>
              <strong className="coach-kpi-value tabular-nums">{latest.weightKg} kg</strong>
              <span className="coach-muted-copy tabular-nums">
                IMC {latest.bmi}
                {delta ? ` • ${formatSignedDelta(delta.weightKg, 'kg')}` : ''}
              </span>
            </div>

            <div className="coach-card coach-rail-card">
              <span className="coach-rail-stat-label">% Gordura Corporal</span>
              <strong className="coach-kpi-value tabular-nums">
                {latest.bodyFatPct !== undefined ? `${latest.bodyFatPct}%` : '—'}
              </strong>
              <span
                className={`coach-muted-copy tabular-nums ${
                  delta?.bodyFatPct !== undefined && delta.bodyFatPct < 0 ? 'status-emerald' : ''
                }`}
              >
                {delta?.bodyFatPct !== undefined
                  ? `${formatSignedDelta(delta.bodyFatPct, '%')} vs anterior`
                  : latest.fatMassKg !== undefined
                    ? `${latest.fatMassKg} kg massa gorda`
                    : 'Sem dobras'}
              </span>
            </div>

            <div className="coach-card coach-rail-card">
              <span className="coach-rail-stat-label">Massa Magra</span>
              <strong className="coach-kpi-value tabular-nums">
                {latest.leanMassKg !== undefined ? `${latest.leanMassKg} kg` : '—'}
              </strong>
              <span
                className={`coach-muted-copy tabular-nums ${
                  delta?.leanMassKg !== undefined && delta.leanMassKg > 0 ? 'status-emerald' : ''
                }`}
              >
                {delta?.leanMassKg !== undefined
                  ? `${formatSignedDelta(delta.leanMassKg, 'kg')} vs anterior`
                  : `Avaliado em ${formatDatePtBr(latest.date)}`}
              </span>
            </div>
          </div>

          {/* Histórico de Avaliações */}
          <div className="coach-card coach-day-card-clean">
            <div className="coach-day-card-header">
              <Scale size={16} style={{ color: 'var(--text-muted)' }} />
              <h3 className="coach-day-title">Histórico de Avaliações ({sorted.length})</h3>
            </div>
            <div className="coach-exercise-preview-list coach-exercise-preview-list--dense">
              {sorted.map((item) => (
                <div key={item.id} className="coach-exercise-preview-row coach-exercise-preview-row--hairline">
                  <div className="coach-exercise-preview-main">
                    <span className="coach-exercise-name tabular-nums">
                      {formatDatePtBr(item.date)} • {item.weightKg} kg
                      {item.bodyFatPct !== undefined ? ` • ${item.bodyFatPct}% gordura` : ''}
                    </span>
                    <span className="coach-exercise-prescription tabular-nums">
                      TMB {item.bmrKcal} kcal • GET {item.tdeeKcal} kcal
                      {item.leanMassKg !== undefined ? ` • Magra ${item.leanMassKg} kg` : ''}
                    </span>
                  </div>
                  {item.notes && <p className="coach-note-subtle">{item.notes}</p>}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
