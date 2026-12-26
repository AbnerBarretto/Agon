import React, { useState } from 'react';
import { Check, Copy, MessageCircle, UserPlus, X } from 'lucide-react';
import { buildCoachInviteLink, buildWhatsAppInviteUrl } from '../../services/coachEngine';

interface CoachInviteModalProps {
  coachName: string;
  onClose: () => void;
  onAddManualStudent: (input: { name: string; phone?: string; email?: string }) => void;
}

export const CoachInviteModal: React.FC<CoachInviteModalProps> = ({
  coachName,
  onClose,
  onAddManualStudent
}) => {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://noxarfit.app';
  const inviteLink = buildCoachInviteLink(coachName, origin);
  const whatsappUrl = buildWhatsAppInviteUrl(inviteLink, coachName);

  const [copied, setCopied] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteLink);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) return;
    onAddManualStudent({
      name: studentName.trim(),
      phone: studentPhone.trim() || undefined
    });
    onClose();
  };

  return (
    <div
      className="coach-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coach-invite-title"
      onClick={onClose}
    >
      <div className="coach-modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <h2 id="coach-invite-title" className="coach-modal-title">
              Convidar aluno
            </h2>
            <p className="coach-modal-subtitle">
              Envie seu link exclusivo para vincular um aluno ao seu painel do NoxarFit.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Fechar modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="coach-invite-link-box">
          <label htmlFor="coach-invite-input" className="coach-field-label">
            Link único de convite
          </label>
          <div className="coach-invite-input-row">
            <input
              id="coach-invite-input"
              type="text"
              readOnly
              value={inviteLink}
              className="coach-input"
              style={{ flex: 1, fontSize: '0.84rem' }}
            />
            <button
              type="button"
              onClick={handleCopy}
              className="coach-btn-cobalt"
              style={{ whiteSpace: 'nowrap' }}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span>{copied ? 'Copiado' : 'Copiar link'}</span>
            </button>
          </div>
        </div>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="coach-btn-secondary"
          style={{ width: '100%', textDecoration: 'none', justifyContent: 'center' }}
        >
          <MessageCircle size={17} />
          <span>Enviar no WhatsApp</span>
        </a>

        <div style={{ borderTop: '1px solid var(--divider)', paddingTop: '14px' }}>
          {!showManualForm ? (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setShowManualForm(true)}
              style={{ width: '100%', justifyContent: 'center', fontSize: '0.84rem' }}
            >
              <UserPlus size={15} />
              <span>Ou cadastrar aluno manualmente agora</span>
            </button>
          ) : (
            <form onSubmit={handleManualSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <span className="coach-field-label">Cadastro rápido</span>
              <input
                type="text"
                placeholder="Nome do aluno (ex: Bruno Alves)"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="coach-input"
                required
                autoFocus
              />
              <input
                type="tel"
                placeholder="WhatsApp com DDD (opcional, ex: 5511999998888)"
                value={studentPhone}
                onChange={(e) => setStudentPhone(e.target.value)}
                className="coach-input"
              />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '4px' }}>
                <button
                  type="button"
                  className="coach-btn-secondary"
                  onClick={() => setShowManualForm(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="coach-btn-cobalt">
                  Adicionar aluno
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
