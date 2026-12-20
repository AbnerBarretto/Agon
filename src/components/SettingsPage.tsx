import React, { useState, useRef, useEffect } from 'react';
import type { UserProfile } from '../types';
import type { ThemeMode } from '../services/storage';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  Globe,
  HardDrive,
  HelpCircle,
  LogOut,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload
} from 'lucide-react';
import { useI18n, type SupportedLanguage } from '../i18n';
import { useHistoryLayer } from '../utils/historyStack';

const LANGUAGE_OPTIONS: Array<{ code: SupportedLanguage; label: string }> = [
  { code: 'pt-BR', label: 'Português (BR)' },
  { code: 'en-US', label: 'English (US)' }
];

interface SettingsPageProps {
  currentUser: UserProfile;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onClose: () => void;
  onOpenExportModal: () => void;
  onImportBackup: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenPrivacyPolicy?: () => void;
  onOpenDownload?: () => void;
  onShowInfoModal: (title: string, message: string) => void;
  onRequestDeleteAccount: () => void;
  onLogout: () => void;
  inlineMode?: boolean;
}

/**
 * Full-screen Instagram-style "Settings and activity" page with grouped sections
 * for appearance (light/dark), language, data export/import, privacy, support, and account.
 */
export const SettingsPage: React.FC<SettingsPageProps> = ({
  currentUser,
  theme,
  onChangeTheme,
  onClose,
  onOpenExportModal,
  onImportBackup,
  onOpenPrivacyPolicy,
  onOpenDownload,
  onShowInfoModal,
  onRequestDeleteAccount,
  onLogout,
  inlineMode = false
}) => {
  const { lang, setLang, t } = useI18n();
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  useHistoryLayer(isLangMenuOpen, () => setIsLangMenuOpen(false), 'language-dropdown');

  useEffect(() => {
    if (!isLangMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setIsLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isLangMenuOpen]);

  const currentLangLabel =
    LANGUAGE_OPTIONS.find((opt) => opt.code === lang)?.label || 'Português (BR)';

  const rowStyle: React.CSSProperties = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '14px 16px',
    backgroundColor: 'transparent',
    border: 'none',
    color: 'var(--text-primary)',
    cursor: 'pointer',
    textAlign: 'left'
  };

  const groupStyle: React.CSSProperties = {
    backgroundColor: 'var(--bg-surface)',
    borderRadius: '16px',
    border: '1px solid var(--divider)',
    overflow: 'visible'
  };

  const dividerStyle: React.CSSProperties = {
    height: '1px',
    backgroundColor: 'var(--divider)',
    marginLeft: '48px'
  };

  const wrapperStyle: React.CSSProperties = inlineMode
    ? { display: 'flex', flexDirection: 'column', gap: '20px' }
    : {
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        backgroundColor: 'var(--bg-primary)',
        overflowY: 'auto',
        paddingBottom: 'calc(36px + var(--safe-bottom))'
      };

  return (
    <div
      className={inlineMode ? undefined : 'agon-settings-page'}
      style={wrapperStyle}
      role={inlineMode ? undefined : 'dialog'}
      aria-label={t('body.progress.settingsPageTitle')}
    >
      {!inlineMode && (
        <header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            backgroundColor: 'var(--bg-primary)',
            borderBottom: '1px solid var(--divider)',
            padding: 'calc(12px + var(--safe-top)) 16px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="icon-btn"
            aria-label={t('common.actions.back')}
          >
            <ArrowLeft size={20} />
          </button>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.15rem',
              fontWeight: 800,
              color: 'var(--text-primary)'
            }}
          >
            {t('body.progress.settingsPageTitle')}
          </h1>
        </header>
      )}

      <div
        style={{
          maxWidth: '580px',
          margin: inlineMode ? '0' : '0 auto',
          padding: inlineMode ? '0' : '20px 16px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '22px'
        }}
      >
        {/* 1. Sua conta */}
        <section>
          <span className="section-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('body.progress.accountSection')}
          </span>
          <div
            style={{
              ...groupStyle,
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px'
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: '1.05rem',
                flexShrink: 0
              }}
            >
              {(currentUser.name || 'A').charAt(0).toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: 'block', fontSize: '0.96rem', color: 'var(--text-primary)' }}>
                {currentUser.name}
              </strong>
              <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                {currentUser.email}
              </span>
              <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {t('body.progress.accountSyncDesc')}
              </span>
            </div>
          </div>
        </section>

        {/* 2. Preferências (Tema Claro/Escuro + Dropdown de Idioma) */}
        <section>
          <span className="section-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('body.progress.preferencesSection')}
          </span>
          <div style={groupStyle}>
            <div
              style={{
                ...rowStyle,
                cursor: 'default'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                {theme === 'light' ? <Sun size={18} color="var(--text-secondary)" /> : <Moon size={18} color="var(--text-secondary)" />}
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: '0.92rem' }}>{t('body.progress.appearanceTitle')}</strong>
                  <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    {t('body.progress.appearanceDesc')}
                  </span>
                </div>
              </div>

              <div
                className="segmented-control"
                role="group"
                aria-label={t('body.progress.appearanceTitle')}
                style={{ backgroundColor: 'var(--bg-primary)', flexShrink: 0 }}
              >
                <button
                  type="button"
                  onClick={() => onChangeTheme('light')}
                  className={`segmented-item ${theme === 'light' ? 'active' : ''}`}
                  style={{ fontSize: '0.78rem', padding: '6px 10px' }}
                >
                  {t('body.progress.themeLight')}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTheme('dark')}
                  className={`segmented-item ${theme === 'dark' ? 'active' : ''}`}
                  style={{ fontSize: '0.78rem', padding: '6px 10px' }}
                >
                  {t('body.progress.themeDark')}
                </button>
              </div>
            </div>

            <div style={dividerStyle} />

            <div
              style={{
                ...rowStyle,
                cursor: 'default'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <Globe size={18} color="var(--text-secondary)" />
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: '0.92rem' }}>{t('body.progress.languageTitle')}</strong>
                  <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    {t('body.progress.languageDesc')}
                  </span>
                </div>
              </div>

              <div ref={langMenuRef} style={{ position: 'relative', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => setIsLangMenuOpen((prev) => !prev)}
                  className="btn-secondary"
                  aria-label={`${t('body.progress.languageTitle')}: ${currentLangLabel}`}
                  aria-haspopup="menu"
                  aria-expanded={isLangMenuOpen}
                  style={{
                    padding: '8px 11px',
                    fontSize: '0.82rem',
                    gap: '6px',
                    minWidth: '146px',
                    justifyContent: 'space-between'
                  }}
                >
                  <span>{currentLangLabel}</span>
                  {isLangMenuOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>

                {isLangMenuOpen && (
                  <div
                    role="menu"
                    aria-label={t('body.progress.languageTitle')}
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      right: 0,
                      minWidth: '100%',
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--divider)',
                      borderRadius: '12px',
                      padding: '4px',
                      boxShadow: 'var(--shadow-floating)',
                      zIndex: 120,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px'
                    }}
                  >
                    {LANGUAGE_OPTIONS.map((opt) => {
                      const isSelected = lang === opt.code;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          role="menuitemradio"
                          aria-checked={isSelected}
                          onClick={() => {
                            setLang(opt.code);
                            setIsLangMenuOpen(false);
                          }}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            padding: '9px 10px',
                            border: 'none',
                            borderRadius: '8px',
                            backgroundColor: isSelected ? 'var(--bg-surface)' : 'transparent',
                            color: 'var(--text-primary)',
                            fontSize: '0.84rem',
                            fontWeight: isSelected ? 700 : 500,
                            cursor: 'pointer',
                            textAlign: 'left',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          <span>{opt.label}</span>
                          {isSelected && <Check size={14} color="var(--accent-primary)" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Seus dados e histórico */}
        <section>
          <span className="section-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('body.progress.dataAndAccount')}
          </span>
          <div style={groupStyle}>
            <button type="button" onClick={onOpenExportModal} style={rowStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Download size={18} color="var(--text-secondary)" />
                <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>{t('body.progress.exportBtn')}</span>
              </div>
              <ChevronRight size={17} color="var(--text-muted)" />
            </button>

            <div style={dividerStyle} />

            <label style={rowStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Upload size={18} color="var(--text-secondary)" />
                <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>{t('body.progress.importBtn')}</span>
              </div>
              <ChevronRight size={17} color="var(--text-muted)" />
              <input
                type="file"
                accept=".json,.csv,text/csv,application/json"
                onChange={onImportBackup}
                style={{ display: 'none' }}
              />
            </label>
          </div>
        </section>

        {/* 4. Privacidade e segurança */}
        <section>
          <span className="section-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('body.progress.privacySection')}
          </span>
          <div style={groupStyle}>
            {onOpenPrivacyPolicy && (
              <>
                <button type="button" onClick={onOpenPrivacyPolicy} style={rowStyle}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <ShieldCheck size={18} color="var(--text-secondary)" />
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: 'block', fontSize: '0.92rem' }}>{t('body.progress.privacyPolicyTitle')}</strong>
                      <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        {t('body.progress.privacyPolicyDesc')}
                      </span>
                    </div>
                  </div>
                  <ChevronRight size={17} color="var(--text-muted)" />
                </button>
                <div style={dividerStyle} />
              </>
            )}

            <button
              type="button"
              onClick={() =>
                onShowInfoModal(
                  t('body.progress.offlineStorageModalTitle'),
                  t('body.progress.offlineStorageModalMsg')
                )
              }
              style={rowStyle}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <HardDrive size={18} color="var(--text-secondary)" />
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: '0.92rem' }}>{t('body.progress.offlineStorageTitle')}</strong>
                  <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    {t('body.progress.offlineStorageDesc')}
                  </span>
                </div>
              </div>
              <ChevronRight size={17} color="var(--text-muted)" />
            </button>

            <div style={dividerStyle} />

            <button
              type="button"
              onClick={onRequestDeleteAccount}
              style={{ ...rowStyle, color: 'var(--accent-crimson)' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Trash2 size={18} color="var(--accent-crimson)" />
                <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>{t('body.progress.deleteAccountBtn')}</span>
              </div>
              <ChevronRight size={17} color="var(--accent-crimson)" />
            </button>
          </div>
        </section>

        {/* 5. Mais informações e suporte */}
        <section>
          <span className="section-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('body.progress.supportSection')}
          </span>
          <div style={groupStyle}>
            {onOpenDownload && (
              <>
                <button type="button" onClick={onOpenDownload} style={rowStyle}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <Smartphone size={18} color="var(--text-secondary)" />
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: 'block', fontSize: '0.92rem' }}>{t('body.progress.installAppTitle')}</strong>
                      <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        {t('body.progress.installAppDesc')}
                      </span>
                    </div>
                  </div>
                  <ChevronRight size={17} color="var(--text-muted)" />
                </button>
                <div style={dividerStyle} />
              </>
            )}

            <button
              type="button"
              onClick={() =>
                onShowInfoModal(
                  t('body.progress.helpModalTitle'),
                  t('body.progress.helpModalMsg')
                )
              }
              style={rowStyle}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <HelpCircle size={18} color="var(--text-secondary)" />
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: '0.92rem' }}>{t('body.progress.helpTitle')}</strong>
                  <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    {t('body.progress.helpDesc')}
                  </span>
                </div>
              </div>
              <ChevronRight size={17} color="var(--text-muted)" />
            </button>
          </div>
        </section>

        {/* 6. Sessão (Sair da conta) */}
        <section>
          <div style={groupStyle}>
            <button
              type="button"
              onClick={onLogout}
              style={{ ...rowStyle, color: 'var(--accent-crimson)' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <LogOut size={18} color="var(--accent-crimson)" />
                <span style={{ fontSize: '0.92rem', fontWeight: 700 }}>{t('body.progress.signOutBtn')}</span>
              </div>
            </button>
          </div>

          <p
            style={{
              textAlign: 'center',
              fontSize: '0.74rem',
              color: 'var(--text-muted)',
              marginTop: '14px'
            }}
          >
            {t('body.progress.versionLabel')}
          </p>
        </section>
      </div>
    </div>
  );
};
