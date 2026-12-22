import React, { useState, useRef, useEffect } from 'react';
import type { UserProfile } from '../types';
import { AgonStorageService, type ThemeMode } from '../services/storage';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  Globe,
  HardDrive,
  HelpCircle,
  Languages,
  LogOut,
  Moon,
  Search,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  UserCircle2,
  X
} from 'lucide-react';
import { useI18n } from '../i18n';
import { useHistoryLayer } from '../utils/historyStack';
import {
  flatRowStyle,
  getSettingsWrapperStyle,
  LANGUAGE_OPTIONS,
  sectionBandStyle,
  sectionTitleStyle
} from './settings/settingsStyles';
import {
  AccountHubView,
  AppearanceView,
  NotificationsView,
  SecurityPrivacyView,
  SettingsStickyHeader
} from './settings/SettingsSubViews';

type SettingsView = 'root' | 'account' | 'security' | 'appearance' | 'notifications';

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
  onTranslateExercises?: () => void;
  onLogout: () => void;
  inlineMode?: boolean;
}

/**
 * Lean orchestrator for Agon's flat multi-level Settings hub.
 * Subviews live in `./settings/SettingsSubViews.tsx`.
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
  onTranslateExercises,
  onLogout,
  inlineMode = false
}) => {
  const { lang, setLang, t } = useI18n();
  const [activeView, setActiveView] = useState<SettingsView>('root');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  useHistoryLayer(activeView === 'account', () => setActiveView('root'), 'settings-account-hub');
  useHistoryLayer(activeView === 'security', () => setActiveView('account'), 'settings-security');
  useHistoryLayer(activeView === 'appearance', () => setActiveView('root'), 'settings-appearance');
  useHistoryLayer(activeView === 'notifications', () => setActiveView('root'), 'settings-notifications');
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

  if (!inlineMode && activeView === 'appearance') {
    return (
      <AppearanceView
        theme={theme}
        onChangeTheme={onChangeTheme}
        onBack={() => setActiveView('root')}
      />
    );
  }

  if (!inlineMode && activeView === 'notifications') {
    return (
      <NotificationsView
        currentUser={currentUser}
        onBack={() => setActiveView('root')}
        onShowInfoModal={onShowInfoModal}
      />
    );
  }

  if (!inlineMode && activeView === 'account') {
    return (
      <AccountHubView
        currentUser={currentUser}
        onBack={() => setActiveView('root')}
        onOpenSecurity={() => setActiveView('security')}
        onOpenExportModal={onOpenExportModal}
        onOpenPrivacyPolicy={onOpenPrivacyPolicy}
        onShowInfoModal={onShowInfoModal}
      />
    );
  }

  if (!inlineMode && activeView === 'security') {
    return (
      <SecurityPrivacyView
        onBack={() => setActiveView('account')}
        onShowInfoModal={onShowInfoModal}
        onOpenExportModal={onOpenExportModal}
        onRequestDeleteAccount={onRequestDeleteAccount}
        onLogout={onLogout}
      />
    );
  }

  const currentLangLabel =
    LANGUAGE_OPTIONS.find((opt) => opt.code === lang)?.label || 'Português (BR)';
  const currentThemeLabel =
    theme === 'light' ? t('body.progress.themeLight') : t('body.progress.themeDark');
  const notificationsEnabled = AgonStorageService.getNotificationPreferences().enabled;
  const currentNotificationsLabel = notificationsEnabled
    ? t('body.progress.notificationsOn')
    : t('body.progress.notificationsOff');

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchesSearch = (...terms: string[]) => {
    if (!normalizedQuery) return true;
    return terms.some((term) => term.toLowerCase().includes(normalizedQuery));
  };

  const showAccountSection = matchesSearch(
    t('body.progress.accountSection'),
    t('body.progress.accountHubTitle'),
    t('body.progress.accountHubSubtitle'),
    t('body.progress.securityPageTitle'),
    t('body.progress.personalDetailsTitle'),
    currentUser.name,
    currentUser.email
  );
  const showAppearance = matchesSearch(
    t('body.progress.appearanceTitle'),
    t('body.progress.themeLight'),
    t('body.progress.themeDark'),
    'tema',
    'theme',
    'dark',
    'light'
  );
  const showNotifications = matchesSearch(
    t('body.progress.notificationsTitle'),
    t('body.progress.notificationsEnabledLabel'),
    'notificacao',
    'notificações',
    'lembrete',
    'streak',
    'sequencia',
    'sequência',
    'alerta',
    'reminder'
  );
  const showLanguage = matchesSearch(
    t('body.progress.languageTitle'),
    'português',
    'english',
    'español',
    'idioma',
    'language'
  );
  const showTranslateExercises =
    Boolean(onTranslateExercises) &&
    matchesSearch(
      t('body.progress.translateExercisesTitle'),
      t('body.progress.translateExercisesDesc'),
      'traduzir',
      'translate',
      'traducir',
      'espanhol',
      'hevy'
    );
  const showExport = matchesSearch(t('body.progress.exportBtn'), 'csv', 'hevy', 'json', 'backup');
  const showImport = matchesSearch(t('body.progress.importBtn'), 'csv', 'hevy', 'json', 'backup');
  const showHowYouUse =
    showAppearance || showNotifications || showLanguage || showTranslateExercises || showExport || showImport;

  const showPrivacyPolicy =
    Boolean(onOpenPrivacyPolicy) &&
    matchesSearch(t('body.progress.privacyPolicyTitle'), t('body.progress.privacySection'));
  const showOfflineStorage = matchesSearch(
    t('body.progress.offlineStorageTitle'),
    t('body.progress.privacySection'),
    'offline'
  );
  const showInstallApp =
    Boolean(onOpenDownload) && matchesSearch(t('body.progress.installAppTitle'), 'pwa', 'app', 'download');
  const showHelp = matchesSearch(t('body.progress.helpTitle'), 'hevy', 'suporte', 'support');
  const showDeleteAccount = matchesSearch(t('body.progress.deleteAccountBtn'), 'excluir', 'delete', 'conta');
  const showPrivacyAndSupport =
    showPrivacyPolicy || showOfflineStorage || showInstallApp || showHelp || showDeleteAccount;

  const showLogout = matchesSearch(t('body.progress.signOutBtn'), 'logout', 'sair');
  const hasAnyMatch = showAccountSection || showHowYouUse || showPrivacyAndSupport || showLogout;

  return (
    <div
      className={inlineMode ? undefined : 'agon-settings-page'}
      style={getSettingsWrapperStyle(inlineMode)}
      role={inlineMode ? undefined : 'dialog'}
      aria-label={t('body.progress.settingsPageTitle')}
    >
      {!inlineMode && (
        <SettingsStickyHeader title={t('body.progress.settingsPageTitle')} onBack={onClose} />
      )}

      <div style={{ maxWidth: '600px', margin: inlineMode ? '0' : '0 auto' }}>
        {!inlineMode && (
          <div style={{ padding: '12px 18px 8px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: 'var(--bg-input)',
                borderRadius: '10px',
                padding: '9px 12px'
              }}
            >
              <Search size={16} color="var(--text-muted)" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('body.progress.settingsSearchPlaceholder')}
                aria-label={t('body.progress.settingsSearchPlaceholder')}
                style={{
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  width: '100%',
                  fontSize: '0.9rem',
                  color: 'var(--text-primary)'
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('common.actions.close')}
                  style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', display: 'flex', cursor: 'pointer' }}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>
        )}

        {!hasAnyMatch && (
          <p style={{ textAlign: 'center', padding: '32px 18px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            {t('body.progress.settingsSearchEmpty', { query: searchQuery })}
          </p>
        )}

        {showAccountSection && (
          <section>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px 4px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                {t('body.progress.accountSection')}
              </span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.76rem', fontWeight: 800, color: 'var(--text-secondary)', letterSpacing: '0.03em' }}>
                Agon
              </span>
            </div>

            <button
              type="button"
              onClick={() => { if (!inlineMode) setActiveView('account'); }}
              style={flatRowStyle}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                <UserCircle2 size={22} strokeWidth={1.7} style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: '0.95rem', fontWeight: 600 }}>
                    {t('body.progress.accountHubTitle')}
                  </strong>
                  <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {t('body.progress.accountHubSubtitle')}
                  </span>
                </div>
              </div>
              {!inlineMode && <ChevronRight size={18} color="var(--text-muted)" />}
            </button>

            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', padding: '0 18px 14px', lineHeight: 1.4 }}>
              {t('body.progress.accountHubHelper')}
            </p>
          </section>
        )}

        {showAccountSection && (showHowYouUse || showPrivacyAndSupport || showLogout) && (
          <div style={sectionBandStyle} />
        )}

        {showHowYouUse && (
          <section>
            <span style={sectionTitleStyle}>{t('body.progress.howYouUseSection')}</span>

            {showAppearance && (
              <button
                type="button"
                onClick={() => {
                  if (inlineMode) {
                    onChangeTheme(theme === 'light' ? 'dark' : 'light');
                  } else {
                    setActiveView('appearance');
                  }
                }}
                style={flatRowStyle}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  {theme === 'light' ? <Sun size={20} strokeWidth={1.8} /> : <Moon size={20} strokeWidth={1.8} />}
                  <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.appearanceTitle')}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                  <span>{currentThemeLabel}</span>
                  <ChevronRight size={18} color="var(--text-muted)" />
                </div>
              </button>
            )}

            {showNotifications && (
              <button
                type="button"
                onClick={() => {
                  if (inlineMode) {
                    const current = AgonStorageService.getNotificationPreferences();
                    AgonStorageService.setNotificationPreferences({
                      ...current,
                      enabled: !current.enabled
                    });
                    void AgonStorageService.syncStreakNotifications({ lang });
                  } else {
                    setActiveView('notifications');
                  }
                }}
                style={flatRowStyle}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <Bell size={20} strokeWidth={1.8} />
                  <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>
                    {t('body.progress.notificationsTitle')}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                  <span>{currentNotificationsLabel}</span>
                  <ChevronRight size={18} color="var(--text-muted)" />
                </div>
              </button>
            )}

            {showLanguage && (
              <div style={{ ...flatRowStyle, cursor: 'default' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <Globe size={20} strokeWidth={1.8} />
                  <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.languageTitle')}</span>
                </div>

                <div ref={langMenuRef} style={{ position: 'relative', flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => setIsLangMenuOpen((prev) => !prev)}
                    aria-label={`${t('body.progress.languageTitle')}: ${currentLangLabel}`}
                    aria-haspopup="menu"
                    aria-expanded={isLangMenuOpen}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      color: 'var(--text-secondary)',
                      fontSize: '0.84rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                      padding: '4px 0'
                    }}
                  >
                    <span>{currentLangLabel}</span>
                    {isLangMenuOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  {isLangMenuOpen && (
                    <div
                      role="menu"
                      aria-label={t('body.progress.languageTitle')}
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 6px)',
                        right: 0,
                        minWidth: '164px',
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--divider)',
                        borderRadius: '10px',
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
                              borderRadius: '6px',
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
            )}

            {showTranslateExercises && onTranslateExercises && (
              <button type="button" onClick={onTranslateExercises} style={flatRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                  <Languages size={20} strokeWidth={1.8} style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: '0.95rem', fontWeight: 500 }}>
                      {t('body.progress.translateExercisesTitle')}
                    </span>
                    <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {t('body.progress.translateExercisesDesc')}
                    </span>
                  </div>
                </div>
                <ChevronRight size={18} color="var(--text-muted)" />
              </button>
            )}

            {showExport && (
              <button type="button" onClick={onOpenExportModal} style={flatRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <Download size={20} strokeWidth={1.8} />
                  <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.exportBtn')}</span>
                </div>
                <ChevronRight size={18} color="var(--text-muted)" />
              </button>
            )}

            {showImport && (
              <label style={flatRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <Upload size={20} strokeWidth={1.8} />
                  <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.importBtn')}</span>
                </div>
                <ChevronRight size={18} color="var(--text-muted)" />
                <input
                  type="file"
                  accept=".json,.csv,text/csv,application/json"
                  onChange={onImportBackup}
                  style={{ display: 'none' }}
                />
              </label>
            )}
          </section>
        )}

        {showHowYouUse && (showPrivacyAndSupport || showLogout) && <div style={sectionBandStyle} />}

        {showPrivacyAndSupport && (
          <section>
            <span style={sectionTitleStyle}>{t('body.progress.privacySection')}</span>

            {showPrivacyPolicy && onOpenPrivacyPolicy && (
              <button type="button" onClick={onOpenPrivacyPolicy} style={flatRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <ShieldCheck size={20} strokeWidth={1.8} />
                  <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.privacyPolicyTitle')}</span>
                </div>
                <ChevronRight size={18} color="var(--text-muted)" />
              </button>
            )}

            {showOfflineStorage && (
              <button
                type="button"
                onClick={() =>
                  onShowInfoModal(
                    t('body.progress.offlineStorageModalTitle'),
                    t('body.progress.offlineStorageModalMsg')
                  )
                }
                style={flatRowStyle}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <HardDrive size={20} strokeWidth={1.8} />
                  <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.offlineStorageTitle')}</span>
                </div>
                <ChevronRight size={18} color="var(--text-muted)" />
              </button>
            )}

            {showInstallApp && onOpenDownload && (
              <button type="button" onClick={onOpenDownload} style={flatRowStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <Smartphone size={20} strokeWidth={1.8} />
                  <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.installAppTitle')}</span>
                </div>
                <ChevronRight size={18} color="var(--text-muted)" />
              </button>
            )}

            {showHelp && (
              <button
                type="button"
                onClick={() =>
                  onShowInfoModal(
                    t('body.progress.helpModalTitle'),
                    t('body.progress.helpModalMsg')
                  )
                }
                style={flatRowStyle}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <HelpCircle size={20} strokeWidth={1.8} />
                  <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.helpTitle')}</span>
                </div>
                <ChevronRight size={18} color="var(--text-muted)" />
              </button>
            )}

            {showDeleteAccount && (
              <button
                type="button"
                onClick={onRequestDeleteAccount}
                style={{ ...flatRowStyle, color: 'var(--accent-crimson)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <Trash2 size={20} strokeWidth={1.8} color="var(--accent-crimson)" />
                  <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.deleteAccountBtn')}</span>
                </div>
                <ChevronRight size={18} color="var(--accent-crimson)" />
              </button>
            )}
          </section>
        )}

        {showPrivacyAndSupport && showLogout && <div style={sectionBandStyle} />}

        {showLogout && (
          <section style={{ paddingTop: '4px' }}>
            <button
              type="button"
              onClick={onLogout}
              style={{ ...flatRowStyle, color: 'var(--accent-crimson)' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <LogOut size={20} strokeWidth={1.8} color="var(--accent-crimson)" />
                <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>{t('body.progress.signOutBtn')}</span>
              </div>
            </button>

            <p style={{ textAlign: 'center', fontSize: '0.74rem', color: 'var(--text-muted)', padding: '12px 18px 8px' }}>
              {t('body.progress.versionLabel')}
            </p>
          </section>
        )}
      </div>
    </div>
  );
};
