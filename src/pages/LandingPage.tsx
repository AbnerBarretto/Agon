import React, { useEffect, useRef, useState } from 'react';
import { Activity, CloudOff, Dumbbell, Smartphone, Timer } from 'lucide-react';
import logoDark from '../assets/logo-dark.png';
import { useHistoryLayer } from '../utils/historyStack';
import { useI18n } from '../i18n';
import './LandingPage.css';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface LandingPageProps {
  isLoggedIn: boolean;
  onOpenApp: () => void;
  onNavigate: (path: string) => void;
}

const PLAY_STORE_URL = import.meta.env.VITE_PLAY_STORE_URL as string | undefined;

export const LandingPage: React.FC<LandingPageProps> = ({
  isLoggedIn,
  onOpenApp,
  onNavigate
}) => {
  const { lang, setLang, t } = useI18n();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallDialogOpen, setIsInstallDialogOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsInstallDialogOpen(false);
      dialogRef.current?.close();
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Light-dismiss fallback for browsers without native dialog `closedby="any"` support (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof HTMLDialogElement === 'undefined' || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const openInstallDialog = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    setIsInstallDialogOpen(true);
  };

  const closeInstallDialog = () => {
    const dialog = dialogRef.current;
    setIsInstallDialogOpen(false);
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  };

  useHistoryLayer(isInstallDialogOpen, closeInstallDialog, 'landing-install-dialog');

  const handleDownloadClick = async () => {
    if (PLAY_STORE_URL && /Android/i.test(navigator.userAgent)) {
      window.open(PLAY_STORE_URL, '_blank', 'noopener,noreferrer');
      return;
    }

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }

    openInstallDialog();
  };

  return (
    <div className="agon-landing-page">
      <header className="agon-landing-header">
        <div className="agon-landing-header-inner">
          <button
            type="button"
            className="agon-landing-brand"
            onClick={() => onNavigate('/')}
            aria-label="NoxarFit"
          >
            <img src={logoDark} alt="" className="agon-landing-brand-icon" />
            <span className="agon-landing-wordmark">NoxarFit</span>
          </button>

          <nav className="agon-landing-nav" aria-label={t('common.nav.ariaLabel')}>
            <button
              type="button"
              className="agon-landing-nav-link"
              onClick={() => setLang(lang === 'pt-BR' ? 'en-US' : 'pt-BR')}
              aria-label={t('common.topbar.languageLabel')}
            >
              {lang === 'pt-BR' ? 'EN' : 'PT'}
            </button>
            <a
              href="/privacidade"
              className="agon-landing-nav-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacidade');
              }}
            >
              {t('public.landing.privacyNav')}
            </a>
            <button
              type="button"
              onClick={onOpenApp}
              className="agon-landing-pill agon-landing-pill-solid"
              style={{ padding: '9px 20px', fontSize: '0.88rem' }}
            >
              {isLoggedIn ? t('public.landing.continueWorkout') : t('public.landing.signIn')}
            </button>
          </nav>
        </div>
      </header>

      <main className="agon-landing-hero">
        <div className="agon-landing-hero-content">
          <div className="agon-landing-heading-group">
            <p className="agon-landing-eyebrow">
              <Smartphone size={14} />
              <span>{t('public.landing.eyebrow')}</span>
            </p>
            <h1 className="agon-landing-title">
              {t('public.landing.titleLine1')}
              <br />
              <span className="agon-landing-title-accent">
                {t('public.landing.titleLine2')}
              </span>
            </h1>
            <p className="agon-landing-subtitle">
              {t('public.landing.subtitle')}
            </p>
          </div>

          <div className="agon-landing-actions">
            <button
              type="button"
              onClick={onOpenApp}
              className="agon-landing-pill agon-landing-pill-outline"
            >
              {isLoggedIn ? t('public.landing.openMyAgon') : t('public.landing.openWebApp')}
            </button>

            <button
              type="button"
              onClick={handleDownloadClick}
              className="agon-landing-pill agon-landing-pill-solid"
            >
              {PLAY_STORE_URL ? t('public.landing.downloadAndroid') : t('public.landing.installApp')}
            </button>
          </div>
        </div>
      </main>

      <section className="agon-landing-features" aria-label={t('public.landing.featuresAria')}>
        <article className="agon-landing-feature-card">
          <span className="agon-landing-feature-icon" aria-hidden="true">
            <Dumbbell size={18} />
          </span>
          <h2>{t('public.landing.feat1Title')}</h2>
          <p>{t('public.landing.feat1Desc')}</p>
        </article>

        <article className="agon-landing-feature-card">
          <span className="agon-landing-feature-icon" aria-hidden="true">
            <Activity size={18} />
          </span>
          <h2>{t('public.landing.feat2Title')}</h2>
          <p>{t('public.landing.feat2Desc')}</p>
        </article>

        <article className="agon-landing-feature-card">
          <span className="agon-landing-feature-icon" aria-hidden="true">
            <Timer size={18} />
          </span>
          <h2>{t('public.landing.feat3Title')}</h2>
          <p>{t('public.landing.feat3Desc')}</p>
        </article>

        <article className="agon-landing-feature-card">
          <span className="agon-landing-feature-icon" aria-hidden="true">
            <CloudOff size={18} />
          </span>
          <h2>{t('public.landing.feat4Title')}</h2>
          <p>{t('public.landing.feat4Desc')}</p>
        </article>
      </section>

      <footer className="agon-landing-footer">
        <div className="agon-landing-footer-inner">
          <span>{t('public.landing.footerCopy', { year: new Date().getFullYear() })}</span>
          <div className="agon-landing-footer-links">
            <a
              href="/app"
              onClick={(e) => {
                e.preventDefault();
                onOpenApp();
              }}
            >
              {t('public.landing.footerWebApp')}
            </a>
            <a
              href="/privacidade"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacidade');
              }}
            >
              {t('public.landing.footerPrivacy')}
            </a>
            <a
              href="/termos"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/termos');
              }}
            >
              {t('public.landing.footerTerms')}
            </a>
            <a
              href="/excluir-conta"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/excluir-conta');
              }}
            >
              {t('public.landing.footerDeleteAccount')}
            </a>
          </div>
        </div>
      </footer>

      <dialog
        ref={dialogRef}
        className="agon-install-dialog"
        aria-labelledby="agon-install-dialog-title"
        onClose={() => setIsInstallDialogOpen(false)}
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div className="agon-install-dialog-content">
          <h1 id="agon-install-dialog-title" className="agon-install-dialog-title">
            {t('public.landing.installDialogTitle')}
          </h1>
          <p className="agon-install-dialog-desc">
            <strong>{t('public.landing.installDialogAndroid')}</strong>: {t('public.landing.installDialogAndroidStep')}{' '}
            <strong>{t('public.landing.installDialogIos')}</strong>: {t('public.landing.installDialogIosStep')}
          </p>
          <div className="agon-install-dialog-actions">
            <button
              type="button"
              onClick={() => {
                closeInstallDialog();
                onOpenApp();
              }}
              className="agon-landing-pill agon-landing-pill-solid agon-install-dialog-btn"
            >
              {t('public.landing.installDialogOpenNow')}
            </button>
            <button
              type="button"
              autoFocus
              onClick={closeInstallDialog}
              className="agon-landing-pill agon-landing-pill-outline agon-install-dialog-btn"
            >
              {t('common.actions.close')}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
};
