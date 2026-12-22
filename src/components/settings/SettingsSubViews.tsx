import React, { useState, useEffect } from 'react';
import type { UserProfile } from '../../types';
import {
  AgonStorageService,
  type NotificationPreferences,
  type ThemeMode
} from '../../services/storage';
import { buildTestNotificationContent } from '../../services/notificationEngine';
import {
  checkNotificationPermission,
  requestNotificationPermission,
  sendTestNotification,
  type NotificationPermissionState
} from '../../utils/nativeBridge';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Check,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  Flame,
  Moon,
  Send,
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

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
}> = ({ checked, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={onChange}
    style={{
      width: '44px',
      height: '26px',
      borderRadius: '999px',
      border: 'none',
      padding: '3px',
      backgroundColor: checked ? 'var(--accent-primary)' : 'var(--bg-input)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: checked ? 'flex-end' : 'flex-start',
      cursor: 'pointer',
      flexShrink: 0,
      transition: 'background-color 0.2s ease'
    }}
  >
    <span
      style={{
        width: '20px',
        height: '20px',
        borderRadius: '50%',
        backgroundColor: checked ? 'var(--accent-contrast)' : 'var(--text-muted)',
        display: 'block'
      }}
    />
  </button>
);

export const NotificationsView: React.FC<{
  currentUser: UserProfile;
  onBack: () => void;
  onShowInfoModal: (title: string, message: string) => void;
}> = ({ currentUser, onBack, onShowInfoModal }) => {
  const { lang, t } = useI18n();
  const [prefs, setPrefs] = useState<NotificationPreferences>(() =>
    AgonStorageService.getNotificationPreferences()
  );
  const [permission, setPermission] = useState<NotificationPermissionState>('prompt');

  useEffect(() => {
    void checkNotificationPermission().then(setPermission);
  }, []);

  const updatePrefs = async (
    next: NotificationPreferences,
    requestPerm = false
  ) => {
    setPrefs(next);
    AgonStorageService.setNotificationPreferences(next);
    if (next.enabled && requestPerm) {
      const permResult = await requestNotificationPermission();
      setPermission(permResult);
    }
    await AgonStorageService.syncStreakNotifications({
      requestPermissionIfNeeded: requestPerm,
      lang
    });
  };

  const handleToggleEnabled = () => {
    const nextEnabled = !prefs.enabled;
    void updatePrefs({ ...prefs, enabled: nextEnabled }, nextEnabled);
  };

  const handleTimeChange = (value: string) => {
    const [hStr, mStr] = value.split(':');
    const hour = Number(hStr);
    const minute = Number(mStr);
    if (Number.isNaN(hour) || Number.isNaN(minute)) return;
    void updatePrefs({
      ...prefs,
      reminderHour: Math.max(0, Math.min(23, hour)),
      reminderMinute: Math.max(0, Math.min(59, minute))
    });
  };

  const handleThresholdChange = (days: 1 | 2 | 3) => {
    void updatePrefs({ ...prefs, inactivityDaysThreshold: days });
  };

  const handleToggleStreakRisk = () => {
    void updatePrefs({ ...prefs, streakRiskAlerts: !prefs.streakRiskAlerts });
  };

  const handleSendTest = async () => {
    const { title, body } = buildTestNotificationContent(currentUser, lang);
    const result = await sendTestNotification(title, body);
    const updatedPerm = await checkNotificationPermission();
    setPermission(updatedPerm);

    if (result === 'sent') {
      onShowInfoModal(
        t('body.progress.notificationsTestSentTitle'),
        t('body.progress.notificationsTestSentMsg')
      );
    } else if (result === 'denied') {
      onShowInfoModal(
        t('body.progress.notificationsTestDeniedTitle'),
        t('body.progress.notificationsTestDeniedMsg')
      );
    } else {
      onShowInfoModal(
        t('body.progress.notificationsTestUnsupportedTitle'),
        t('body.progress.notificationsTestUnsupportedMsg')
      );
    }
  };

  const timeValue = `${String(prefs.reminderHour).padStart(2, '0')}:${String(
    prefs.reminderMinute
  ).padStart(2, '0')}`;

  const nextPlan = AgonStorageService.getScheduledReminderPlan(lang)[0];
  const nextScheduleLabel = nextPlan
    ? t('body.progress.notificationsNextValue', {
        date: nextPlan.scheduleAt.toLocaleDateString(lang, {
          weekday: 'short',
          day: '2-digit',
          month: 'short'
        }),
        time: nextPlan.scheduleAt.toLocaleTimeString(lang, {
          hour: '2-digit',
          minute: '2-digit'
        })
      })
    : t('body.progress.notificationsNoneScheduled');

  return (
    <div
      className="agon-settings-page"
      style={getSettingsWrapperStyle(false)}
      role="dialog"
      aria-label={t('body.progress.notificationsTitle')}
    >
      <SettingsStickyHeader title={t('body.progress.notificationsTitle')} onBack={onBack} />

      <div style={{ maxWidth: '600px', margin: '0 auto', paddingTop: '8px' }}>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', padding: '8px 18px 14px', lineHeight: 1.45 }}>
          {t('body.progress.notificationsDesc')}
        </p>

        {permission === 'denied' && (
          <div
            style={{
              margin: '0 18px 14px',
              padding: '12px 14px',
              borderRadius: '12px',
              backgroundColor: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              fontSize: '0.8rem',
              lineHeight: 1.4,
              color: 'var(--text-primary)'
            }}
          >
            {t('body.progress.notificationsPermissionDeniedBanner')}
          </div>
        )}

        <div style={{ ...flatRowStyle, cursor: 'default' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
            <Bell size={20} strokeWidth={1.8} style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: '0.95rem', fontWeight: 600 }}>
                {t('body.progress.notificationsEnabledLabel')}
              </span>
              <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {t('body.progress.notificationsEnabledHint')}
              </span>
            </div>
          </div>
          <ToggleSwitch
            checked={prefs.enabled}
            onChange={handleToggleEnabled}
            ariaLabel={t('body.progress.notificationsEnabledLabel')}
          />
        </div>

        {prefs.enabled && (
          <>
            <div style={hairlineStyle} />

            <div style={{ ...flatRowStyle, cursor: 'default' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                <Clock size={20} strokeWidth={1.8} style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: '0.95rem', fontWeight: 500 }}>
                    {t('body.progress.notificationsTimeLabel')}
                  </span>
                  <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {t('body.progress.notificationsTimeHint')}
                  </span>
                </div>
              </div>
              <input
                type="time"
                value={timeValue}
                onChange={(e) => handleTimeChange(e.target.value)}
                aria-label={t('body.progress.notificationsTimeLabel')}
                style={{
                  border: '1px solid var(--divider)',
                  borderRadius: '8px',
                  padding: '6px 10px',
                  backgroundColor: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  flexShrink: 0
                }}
              />
            </div>

            <div style={hairlineStyle} />

            <div style={{ padding: '14px 18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
                <BellRing size={20} strokeWidth={1.8} style={{ flexShrink: 0 }} />
                <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>
                  {t('body.progress.notificationsDaysLabel')}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', paddingLeft: '34px' }}>
                {([1, 2, 3] as const).map((days) => {
                  const selected = prefs.inactivityDaysThreshold === days;
                  const unit =
                    days === 1
                      ? t('body.progress.notificationsDaySingular')
                      : t('body.progress.notificationsDayPlural');
                  return (
                    <button
                      key={days}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleThresholdChange(days)}
                      style={{
                        padding: '9px 10px',
                        borderRadius: '10px',
                        border: selected
                          ? '1px solid var(--accent-primary)'
                          : '1px solid var(--divider)',
                        backgroundColor: selected ? 'var(--accent-primary)' : 'var(--bg-surface)',
                        color: selected ? 'var(--accent-contrast)' : 'var(--text-primary)',
                        fontSize: '0.84rem',
                        fontWeight: selected ? 700 : 500,
                        cursor: 'pointer'
                      }}
                    >
                      {t('body.progress.notificationsDaysOption', { days, unit })}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={hairlineStyle} />

            <div style={{ ...flatRowStyle, cursor: 'default' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                <Flame size={20} strokeWidth={1.8} style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: '0.95rem', fontWeight: 500 }}>
                    {t('body.progress.notificationsStreakRiskLabel')}
                  </span>
                  <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {t('body.progress.notificationsStreakRiskHint')}
                  </span>
                </div>
              </div>
              <ToggleSwitch
                checked={prefs.streakRiskAlerts}
                onChange={handleToggleStreakRisk}
                ariaLabel={t('body.progress.notificationsStreakRiskLabel')}
              />
            </div>

            <div style={sectionBandStyle} />

            <div style={{ padding: '14px 18px' }}>
              <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                {t('body.progress.notificationsNextLabel')}
              </span>
              <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                {nextScheduleLabel}
              </strong>
            </div>

            <div style={hairlineStyle} />

            <button type="button" onClick={() => void handleSendTest()} style={flatRowStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <Send size={19} strokeWidth={1.8} color="var(--accent-primary)" />
                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
                  {t('body.progress.notificationsTestBtn')}
                </span>
              </div>
              <ChevronRight size={18} color="var(--text-muted)" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
