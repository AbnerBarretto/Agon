import React, { useState } from 'react';
import { Play, X } from 'lucide-react';
import type { InAppStreakAlert } from '../services/notificationEngine';
import type { SupportedLanguage } from '../i18n/types';
import { AgonStreakMascot } from './AgonStreakMascot';

interface StreakFloatingMascotProps {
  alert: InAppStreakAlert;
  lang: SupportedLanguage;
  actionLabel: string;
  dismissLabel: string;
  canStartWorkout: boolean;
  onStartWorkout: () => void;
  onDismiss: () => void;
}

function getCompactBadgeText(alert: InAppStreakAlert, lang: SupportedLanguage): string {
  if (alert.severity === 'urgent') {
    if (lang === 'en-US') return 'Last day!';
    if (lang === 'es-ES') return '¡Último día!';
    return 'Último dia!';
  }
  const days = alert.daysSinceLastWorkout;
  if (lang === 'en-US') return `${days}d off`;
  if (lang === 'es-ES') return `${days}d sin ir`;
  return days === 1 ? '1 falta' : `${days} faltas`;
}

/**
 * TikTok-coin-inspired floating streak mascot shown on the main Today screen
 * ONLY when the user has an active streak and is missing workouts (`gentle` / `urgent`).
 * Includes a minimalist top-right `X` dismiss button and an expandable speech bubble.
 */
export const StreakFloatingMascot: React.FC<StreakFloatingMascotProps> = ({
  alert,
  lang,
  actionLabel,
  dismissLabel,
  canStartWorkout,
  onStartWorkout,
  onDismiss
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const isUrgent = alert.severity === 'urgent';
  const badgeText = getCompactBadgeText(alert, lang);
  const accentColor = isUrgent ? '#EF4444' : '#F59E0B';

  return (
    <div
      role="status"
      style={{
        position: 'fixed',
        right: '16px',
        bottom: 'calc(88px + var(--safe-bottom))',
        zIndex: 40,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: '10px',
        pointerEvents: 'none'
      }}
    >
      {/* Balão compacto ao tocar no mascote */}
      {isExpanded && (
        <div
          style={{
            width: 'min(290px, calc(100vw - 32px))',
            padding: '14px 16px',
            borderRadius: '18px',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-medium)',
            boxShadow: 'var(--shadow-floating)',
            pointerEvents: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span
              className="tabular-nums"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.74rem',
                fontWeight: 700,
                color: accentColor,
                letterSpacing: '0.02em',
                textTransform: 'uppercase'
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor: accentColor
                }}
              />
              {alert.currentStreakDays}d • {badgeText}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }} aria-hidden="true">
                {[0, 1].map((idx) => (
                  <span
                    key={idx}
                    style={{
                      width: '12px',
                      height: '4px',
                      borderRadius: '999px',
                      backgroundColor:
                        idx < alert.shieldsRemaining ? 'var(--text-primary)' : 'var(--divider)'
                    }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                aria-label={lang === 'en-US' ? 'Close details' : lang === 'es-ES' ? 'Cerrar detalles' : 'Fechar detalhes'}
                style={{
                  width: '28px',
                  height: '28px',
                  margin: '-4px -6px -4px 0',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div>
            <strong
              style={{
                display: 'block',
                fontFamily: 'var(--font-display)',
                fontSize: '0.94rem',
                fontWeight: 700,
                lineHeight: 1.25,
                color: 'var(--text-primary)',
                marginBottom: '4px'
              }}
            >
              {alert.title}
            </strong>
            <p
              style={{
                fontSize: '0.8rem',
                lineHeight: 1.45,
                color: 'var(--text-secondary)',
                margin: 0
              }}
            >
              {alert.body}
            </p>
          </div>

          {canStartWorkout && (
            <button
              type="button"
              onClick={() => {
                setIsExpanded(false);
                onStartWorkout();
              }}
              style={{
                width: '100%',
                minHeight: '40px',
                padding: '0 14px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast)',
                fontSize: '0.83rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Play size={13} fill="currentColor" />
              <span>{actionLabel}</span>
            </button>
          )}
        </div>
      )}

      {/* Mascote flutuante estilo moeda do TikTok com botão X minimalista no topo lateral */}
      <div
        style={{
          position: 'relative',
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'center',
          pointerEvents: 'auto'
        }}
      >
        {/* Botão X bem minimalista ao lado do topo do mascote */}
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          style={{
            position: 'absolute',
            top: '-4px',
            right: '-4px',
            zIndex: 2,
            width: '22px',
            height: '22px',
            borderRadius: '999px',
            border: '1px solid var(--border-medium)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            padding: 0,
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.18)'
          }}
        >
          <X size={12} strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          aria-label={alert.title}
          style={{
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            filter: 'drop-shadow(0 8px 18px rgba(0, 0, 0, 0.28))'
          }}
        >
          <AgonStreakMascot mood={isUrgent ? 'urgent' : 'at_risk'} size={64} interactive={false} />
          <span
            className="tabular-nums"
            style={{
              marginTop: '-6px',
              padding: '3px 9px',
              borderRadius: '999px',
              backgroundColor: 'var(--bg-elevated)',
              border: `1px solid ${isUrgent ? 'rgba(239, 68, 68, 0.45)' : 'var(--border-medium)'}`,
              color: isUrgent ? '#EF4444' : 'var(--text-primary)',
              fontSize: '0.68rem',
              fontWeight: 800,
              letterSpacing: '0.01em',
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.16)'
            }}
          >
            {badgeText}
          </span>
        </button>
      </div>
    </div>
  );
};
