import React, { useState } from 'react';
import { Award, Check, MessageCircle, ShieldCheck, X } from 'lucide-react';
import type { CoachProfileSettings } from '../../services/coachEngine';

interface CoachSettingsModalProps {
  settings: CoachProfileSettings;
  activeStudentsCount: number;
  onSave: (next: CoachProfileSettings) => void;
  onClose: () => void;
}

export const CoachSettingsModal: React.FC<CoachSettingsModalProps> = ({
  settings,
  activeStudentsCount,
  onSave,
  onClose
}) => {
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp);
  const [cref, setCref] = useState(settings.cref);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...settings,
      whatsapp: whatsapp.trim(),
      cref: cref.trim()
    });
    onClose();
  };

  return (
    <div
      className="coach-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coach-settings-title"
      onClick={onClose}
    >
      <div className="coach-modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <h2 id="coach-settings-title" className="coach-modal-title">
              Perfil Profissional
            </h2>
            <p className="coach-modal-subtitle">
              Configure seus dados de atendimento e acompanhe o limite do seu plano.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Fechar configurações"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label htmlFor="coach-settings-whatsapp" className="coach-field-label" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <MessageCircle size={13} />
              <span>WhatsApp profissional (opcional)</span>
            </label>
            <input
              id="coach-settings-whatsapp"
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="Ex: 5511999998888"
              className="coach-input"
            />
          </div>

          <div>
            <label htmlFor="coach-settings-cref" className="coach-field-label" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Award size={13} />
              <span>CREF / Certificação (opcional)</span>
            </label>
            <input
              id="coach-settings-cref"
              type="text"
              value={cref}
              onChange={(e) => setCref(e.target.value)}
              placeholder="Ex: CREF 123456-G/SP"
              className="coach-input"
            />
          </div>

          <div className="coach-settings-plan-box">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '0.88rem' }}>
                <ShieldCheck size={16} style={{ color: 'var(--coach-cobalt)' }} />
                <span>{settings.planName}</span>
              </span>
              <span className="coach-muted-copy tabular-nums">
                {activeStudentsCount} de {settings.studentLimit} alunos ativos
              </span>
            </div>
            <p className="coach-muted-copy" style={{ marginTop: '6px', fontSize: '0.78rem' }}>
              Acesso MVP gratuito para gerenciar seus primeiros alunos sem limite de fichas ou histórico.
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
            <button type="button" className="coach-btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="coach-btn-cobalt">
              <Check size={16} />
              <span>Salvar perfil</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
