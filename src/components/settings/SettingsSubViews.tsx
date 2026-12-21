import React from 'react';
import type { UserProfile } from '../../types';
import type { ThemeMode } from '../../services/storage';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  FileSpreadsheet,
  Moon,
  Shield,
  ShieldCheck,
  Sun,
  User
} from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  flatRowStyle,
  getSettingsWrapperStyle,
  hairlineStyle,
  sectionBandStyle,
  sectionTitleStyle
} from './settingsStyles';

export const SettingsStickyHeader: React.FC<{
  title: string;
  onBack: () => void;
  rightSlot?: React.ReactNode;
}> = ({ title, onBack, rightSlot }) => {
  const { t } = useI18n();
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        backgroundColor: 'var(--bg-primary)',
        borderBottom: '1px solid var(--divider)',
        padding: 'calc(12px + var(--safe-top)) 14px 12px',
        display: 'grid',
        gridTemplateColumns: '40px 1fr 40px',
        alignItems: 'center'
      }}
    >
      <button
        type="button"
        onClick={onBack}
        className="icon-btn"
        style={{ backgroundColor: 'transparent' }}
        aria-label={t('common.actions.back')}
      >
        <ArrowLeft size={21} />
      </button>
      <h1
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: '1.05rem',
          fontWeight: 800,
          color: 'var(--text-primary)',
          textAlign: 'center'
        }}
      >
        {title}
      </h1>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>{rightSlot}</div>
    </header>
  );
};

export const AppearanceView: React.FC<{
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onBack: () => void;
}> = ({ theme, onChangeTheme, onBack }) => {
  const { t } = useI18n();
  return (
    <div
      className="agon-settings-page"
      style={getSettingsWrapperStyle(false)}
      role="dialog"
      aria-label={t('body.progress.appearanceTitle')}
    >
      <SettingsStickyHeader title={t('body.progress.appearanceTitle')} onBack={onBack} />
      <div style={{ maxWidth: '600px', margin: '0 auto', paddingTop: '8px' }}>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', padding: '8px 18px 14px' }}>
          {t('body.progress.appearanceDesc')}
        </p>

        <button
          type="button"
          onClick={() => onChangeTheme('light')}
          style={flatRowStyle}
          aria-pressed={theme === 'light'}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Sun size={20} strokeWidth={1.8} />
            <span style={{ fontSize: '0.96rem', fontWeight: theme === 'light' ? 700 : 500 }}>
              {t('body.progress.themeLight')}
            </span>
          </div>
          {theme === 'light' && <Check size={18} color="var(--accent-primary)" />}
        </button>

        <div style={hairlineStyle} />

        <button
          type="button"
          onClick={() => onChangeTheme('dark')}
          style={flatRowStyle}
          aria-pressed={theme === 'dark'}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Moon size={20} strokeWidth={1.8} />
            <span style={{ fontSize: '0.96rem', fontWeight: theme === 'dark' ? 700 : 500 }}>
              {t('body.progress.themeDark')}
            </span>
          </div>
          {theme === 'dark' && <Check size={18} color="var(--accent-primary)" />}
        </button>
      </div>
    </div>
  );
};

export const AccountHubView: React.FC<{
  currentUser: UserProfile;
  onBack: () => void;
  onOpenSecurity: () => void;
  onOpenExportModal: () => void;
  onOpenPrivacyPolicy?: () => void;
  onShowInfoModal: (title: string, message: string) => void;
}> = ({
  currentUser,
  onBack,
  onOpenSecurity,
  onOpenExportModal,
  onOpenPrivacyPolicy,
  onShowInfoModal
}) => {
  const { t } = useI18n();
  return (
    <div
      className="agon-settings-page"
      style={getSettingsWrapperStyle(false)}
      role="dialog"
      aria-label={t('body.progress.accountHubTitle')}
    >
      <SettingsStickyHeader
        title={t('body.progress.accountHubTitle')}
        onBack={onBack}
        rightSlot={
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '0.72rem',
              fontWeight: 800,
              color: 'var(--text-muted)',
              letterSpacing: '0.04em'
            }}
          >
            AGON
          </span>
        }
      />

      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div style={{ padding: '18px 18px 14px', textAlign: 'center' }}>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {t('body.progress.accountHubHeaderDesc')}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '12px 18px 18px' }}>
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
            <span style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
              {currentUser.email}
            </span>
          </div>
        </div>

        <div style={sectionBandStyle} />

        <span style={sectionTitleStyle}>{t('body.progress.accountSettingsSection')}</span>

        <button type="button" onClick={onOpenSecurity} style={flatRowStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Shield size={20} strokeWidth={1.8} />
            <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.securityPageTitle')}</span>
          </div>
          <ChevronRight size={18} color="var(--text-muted)" />
        </button>

        <div style={hairlineStyle} />

        <button
          type="button"
          onClick={() =>
            onShowInfoModal(
              t('body.progress.personalDetailsTitle'),
              t('body.progress.personalDetailsModalMsg', {
                name: currentUser.name,
                email: currentUser.email
              })
            )
          }
          style={flatRowStyle}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <User size={20} strokeWidth={1.8} />
            <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.personalDetailsTitle')}</span>
          </div>
          <ChevronRight size={18} color="var(--text-muted)" />
        </button>

        <div style={hairlineStyle} />

        <button type="button" onClick={onOpenExportModal} style={flatRowStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <FileSpreadsheet size={20} strokeWidth={1.8} />
            <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.yourInfoTitle')}</span>
          </div>
          <ChevronRight size={18} color="var(--text-muted)" />
        </button>

        {onOpenPrivacyPolicy && (
          <>
            <div style={hairlineStyle} />
            <button type="button" onClick={onOpenPrivacyPolicy} style={flatRowStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <ShieldCheck size={20} strokeWidth={1.8} />
                <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.privacyPolicyTitle')}</span>
              </div>
              <ChevronRight size={18} color="var(--text-muted)" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export const SecurityPrivacyView: React.FC<{
  onBack: () => void;
  onShowInfoModal: (title: string, message: string) => void;
  onOpenExportModal: () => void;
  onRequestDeleteAccount: () => void;
  onLogout: () => void;
}> = ({ onBack, onShowInfoModal, onOpenExportModal, onRequestDeleteAccount, onLogout }) => {
  const { t } = useI18n();
  return (
    <div
      className="agon-settings-page"
      style={getSettingsWrapperStyle(false)}
      role="dialog"
      aria-label={t('body.progress.securityPageTitle')}
    >
      <SettingsStickyHeader title={t('body.progress.securityPageTitle')} onBack={onBack} />

      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div style={{ padding: '16px 18px 6px' }}>
          <strong style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-primary)' }}>
            {t('body.progress.securityAccessSection')}
          </strong>
          <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
            {t('body.progress.securityAccessDesc')}
          </span>
        </div>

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
          <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.offlineStorageTitle')}</span>
          <ChevronRight size={18} color="var(--text-muted)" />
        </button>

        <div style={hairlineStyle} />

        <button type="button" onClick={onLogout} style={flatRowStyle}>
          <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.signOutBtn')}</span>
          <ChevronRight size={18} color="var(--text-muted)" />
        </button>

        <div style={sectionBandStyle} />

        <div style={{ padding: '16px 18px 6px' }}>
          <strong style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-primary)' }}>
            {t('body.progress.securityDataSection')}
          </strong>
          <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
            {t('body.progress.securityDataDesc')}
          </span>
        </div>

        <button type="button" onClick={onOpenExportModal} style={flatRowStyle}>
          <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{t('body.progress.exportBtn')}</span>
          <ChevronRight size={18} color="var(--text-muted)" />
        </button>

        <div style={hairlineStyle} />

        <button
          type="button"
          onClick={onRequestDeleteAccount}
          style={{ ...flatRowStyle, color: 'var(--accent-crimson)' }}
        >
          <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>{t('body.progress.deleteAccountBtn')}</span>
          <ChevronRight size={18} color="var(--accent-crimson)" />
        </button>
      </div>
    </div>
  );
};
