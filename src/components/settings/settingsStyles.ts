import type React from 'react';
import type { SupportedLanguage } from '../../i18n';

export const LANGUAGE_OPTIONS: Array<{ code: SupportedLanguage; label: string }> = [
  { code: 'pt-BR', label: 'Português (BR)' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'es-ES', label: 'Español' }
];

export const flatRowStyle: React.CSSProperties = {
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '14px',
  padding: '14px 18px',
  backgroundColor: 'transparent',
  border: 'none',
  color: 'var(--text-primary)',
  cursor: 'pointer',
  textAlign: 'left'
};

export const sectionBandStyle: React.CSSProperties = {
  height: '6px',
  backgroundColor: 'var(--bg-surface)',
  width: '100%'
};

export const hairlineStyle: React.CSSProperties = {
  height: '1px',
  backgroundColor: 'var(--divider)',
  marginLeft: '52px'
};

export const sectionTitleStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  fontWeight: 600,
  color: 'var(--text-secondary)',
  padding: '16px 18px 6px',
  display: 'block'
};

export function getSettingsWrapperStyle(inlineMode: boolean): React.CSSProperties {
  if (inlineMode) {
    return { display: 'flex', flexDirection: 'column', gap: '0px' };
  }
  return {
    position: 'fixed',
    inset: 0,
    zIndex: 90,
    backgroundColor: 'var(--bg-primary)',
    overflowY: 'auto',
    paddingBottom: 'calc(40px + var(--safe-bottom))'
  };
}
