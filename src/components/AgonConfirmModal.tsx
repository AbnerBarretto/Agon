import React from 'react';
import { Trash2, CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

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
  if (!modal.isOpen) return null;

  const type = modal.type || 'danger';

  const getIconConfig = () => {
    switch (type) {
      case 'danger':
        return {
          icon: <Trash2 size={26} color="#DC2626" strokeWidth={2.4} />,
          bg: 'rgba(220, 38, 38, 0.15)',
          border: '1px solid rgba(220, 38, 38, 0.35)',
          confirmBtnBg: '#DC2626',
          confirmBtnHover: '#B91C1C'
        };
      case 'success':
        return {
          icon: <CheckCircle2 size={26} color="#10B981" strokeWidth={2.4} />,
          bg: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid rgba(16, 185, 129, 0.35)',
          confirmBtnBg: '#10B981',
          confirmBtnHover: '#059669'
        };
      case 'warning':
        return {
          icon: <AlertTriangle size={26} color="#F59E0B" strokeWidth={2.4} />,
          bg: 'rgba(245, 158, 11, 0.15)',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          confirmBtnBg: '#434750',
          confirmBtnHover: '#4F5460'
        };
      case 'info':
      default:
        return {
          icon: <Info size={26} color="var(--accent-blue)" strokeWidth={2.4} />,
          bg: 'rgba(79, 134, 247, 0.15)',
          border: '1px solid rgba(79, 134, 247, 0.35)',
          confirmBtnBg: 'var(--accent-blue)',
          confirmBtnHover: '#3b78f0'
        };
    }
  };

  const config = getIconConfig();
  const hasCancel = !!modal.onCancel;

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

  return (
    <div 
      className="modal-overlay" 
      onClick={handleCancel}
      style={{ 
        alignItems: 'center', 
        padding: '16px', 
        zIndex: 200,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '380px',
          backgroundColor: '#151821',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '20px',
          padding: '24px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6)',
          position: 'relative',
          animation: 'modalSlideUp 0.2s ease-out'
        }}
      >
        {/* Botão fechar sutil no topo */}
        <button
          type="button"
          onClick={handleCancel}
          style={{
            position: 'absolute',
            top: '14px',
            right: '14px',
            background: 'none',
            border: 'none',
            color: '#8E95A5',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          title="Fechar"
        >
          <X size={18} />
        </button>

        {/* Círculo do Ícone */}
        <div
          style={{
            width: '54px',
            height: '54px',
            borderRadius: '50%',
            backgroundColor: config.bg,
            border: config.border,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '14px'
          }}
        >
          {config.icon}
        </div>

        {/* Título */}
        <h3
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.18rem',
            fontWeight: 800,
            color: '#FFFFFF',
            margin: '0 0 8px',
            letterSpacing: '0.3px'
          }}
        >
          {modal.title}
        </h3>

        {/* Mensagem descritiva */}
        <p
          style={{
            fontSize: '0.86rem',
            color: '#8E95A5',
            lineHeight: '1.45',
            margin: '0 0 22px'
          }}
        >
          {modal.message}
        </p>

        {/* Botões de Ação */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: hasCancel ? 'column' : 'row',
            gap: '10px'
          }}
        >
          <button
            type="button"
            onClick={handleConfirm}
            style={{
              width: '100%',
              backgroundColor: config.confirmBtnBg,
              border: 'none',
              borderRadius: '12px',
              padding: '13px 18px',
              color: '#FFFFFF',
              fontFamily: 'var(--font-display)',
              fontSize: '0.88rem',
              fontWeight: 800,
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
              cursor: 'pointer',
              boxShadow: type === 'danger' ? '0 2px 8px rgba(220, 38, 38, 0.4)' : '0 2px 6px rgba(0, 0, 0, 0.3)',
              transition: 'background-color 0.2s ease'
            }}
          >
            {modal.confirmText || (hasCancel ? 'Confirmar' : 'Entendido')}
          </button>

          {hasCancel && (
            <button
              type="button"
              onClick={handleCancel}
              style={{
                width: '100%',
                backgroundColor: '#202430',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '12px',
                padding: '12px 18px',
                color: '#FFFFFF',
                fontFamily: 'var(--font-display)',
                fontSize: '0.86rem',
                fontWeight: 800,
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
                cursor: 'pointer',
                transition: 'background-color 0.2s ease'
              }}
            >
              {modal.cancelText || 'Cancelar'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
