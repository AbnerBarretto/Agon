import React from 'react';
import { Trash2, CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { useHistoryLayer } from '../utils/historyStack';
import { useI18n } from '../i18n';

export type AgonModalType = 'danger' | 'success' | 'warning' | 'info';

export interface AgonModalState {
  isOpen: boolean;
  type?: AgonModalType;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}

interface AgonConfirmModalProps {
  modal: AgonModalState;
  onClose: () => void;
}

export const AgonConfirmModal: React.FC<AgonConfirmModalProps> = ({ modal, onClose }) => {
  const { t } = useI18n();
  const handleConfirm = () => {
    if (modal.onConfirm) {
      modal.onConfirm();
    }
    onClose();
  };

  const handleCancel = () => {
    if (modal.onCancel) {
      modal.onCancel();
    }
    onClose();
  };

  useHistoryLayer(modal.isOpen, handleCancel, 'confirm-modal');

  if (!modal.isOpen) return null;

  const type = modal.type || 'danger';

  const getIconConfig = () => {
    switch (type) {
      case 'danger':
        return {
          icon: <Trash2 size={22} color="var(--accent-crimson)" />,
          confirmBtnBg: 'var(--accent-crimson)',
          confirmBtnColor: '#FFFFFF'
        };
      case 'success':
        return {
          icon: <CheckCircle2 size={22} color="var(--accent-emerald)" />,
          confirmBtnBg: 'var(--accent-primary)',
          confirmBtnColor: 'var(--accent-contrast)'
        };
      case 'warning':
        return {
          icon: <AlertTriangle size={22} color="var(--text-primary)" />,
          confirmBtnBg: 'var(--accent-primary)',
          confirmBtnColor: 'var(--accent-contrast)'
        };
      case 'info':
      default:
        return {
          icon: <Info size={22} color="var(--text-primary)" />,
          confirmBtnBg: 'var(--accent-primary)',
          confirmBtnColor: 'var(--accent-contrast)'
        };
    }
  };

  const config = getIconConfig();
  const hasCancel = !!modal.onCancel || !!modal.cancelText;

  return (
    <div 
      className="modal-overlay" 
      onClick={handleCancel}
      style={{ alignItems: 'center', padding: '16px', zIndex: 200 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '380px',
          backgroundColor: 'var(--bg-primary)',
          borderRadius: '22px',
          padding: '28px 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          boxShadow: 'var(--shadow-floating)',
          position: 'relative'
        }}
      >
        <button
          type="button"
          onClick={handleCancel}
          className="icon-btn"
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            width: '32px',
            height: '32px'
          }}
          title={t('common.actions.close')}
        >
          <X size={16} />
        </button>

        <div
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            backgroundColor: 'var(--bg-surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px'
          }}
        >
          {config.icon}
        </div>

        <h3
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.25rem',
            fontWeight: 800,
            color: 'var(--text-primary)',
            marginBottom: '8px',
            letterSpacing: '-0.3px'
          }}
        >
          {modal.title}
        </h3>

        <p
          style={{
            fontSize: '0.9rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.5,
            marginBottom: '24px'
          }}
        >
          {modal.message}
        </p>

        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          <button
            type="button"
            onClick={handleConfirm}
            style={{
              width: '100%',
              backgroundColor: config.confirmBtnBg,
              color: config.confirmBtnColor,
              border: 'none',
              borderRadius: '14px',
              padding: '14px 18px',
              fontFamily: 'var(--font-display)',
              fontSize: '0.92rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {modal.confirmText || t('common.actions.confirm')}
          </button>

          {hasCancel && (
            <button
              type="button"
              onClick={handleCancel}
              className="btn-secondary"
              style={{ width: '100%' }}
            >
              {modal.cancelText || t('common.actions.cancel')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
