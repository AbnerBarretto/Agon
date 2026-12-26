import React from 'react';
import { ArrowLeft } from 'lucide-react';
import logoDark from '../assets/logo-dark.png';
import { useI18n } from '../i18n';
import './LandingPage.css';

interface LegalPageProps {
  onNavigate: (path: string) => void;
  onOpenApp: () => void;
}

const LegalHeader: React.FC<LegalPageProps> = ({ onNavigate, onOpenApp }) => {
  const { t } = useI18n();
  return (
    <header className="agon-landing-header">
      <div className="agon-landing-header-inner">
        <button
          type="button"
          className="agon-landing-brand"
          onClick={() => onNavigate('/')}
          aria-label={t('public.legal.backHomeAria')}
        >
          <img src={logoDark} alt="" className="agon-landing-brand-icon" />
          <span className="agon-landing-wordmark">NoxarFit</span>
        </button>

        <div className="agon-landing-nav">
          <button
            type="button"
            className="agon-landing-nav-link"
            onClick={() => onNavigate('/')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <ArrowLeft size={15} />
            <span>{t('public.legal.homeBtn')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenApp}
            className="agon-landing-pill agon-landing-pill-solid"
            style={{ padding: '9px 18px', fontSize: '0.86rem' }}
          >
            {t('public.legal.openAppBtn')}
          </button>
        </div>
      </div>
    </header>
  );
};

export const PrivacyPolicyPage: React.FC<LegalPageProps> = ({ onNavigate, onOpenApp }) => {
  const { t } = useI18n();
  return (
    <div className="agon-landing-page">
      <LegalHeader onNavigate={onNavigate} onOpenApp={onOpenApp} />

      <main className="agon-legal-main">
        <div>
          <p className="agon-landing-eyebrow" style={{ marginBottom: '12px' }}>
            {t('public.legal.privacyUpdated')}
          </p>
          <h1>{t('public.legal.privacyTitle')}</h1>
        </div>

        <section className="agon-legal-section">
          <h2>{t('public.legal.privacyS1Title')}</h2>
          <p>{t('public.legal.privacyS1Intro')}</p>
          <ul>
            <li>{t('public.legal.privacyS1Item1')}</li>
            <li>{t('public.legal.privacyS1Item2')}</li>
            <li>{t('public.legal.privacyS1Item3')}</li>
          </ul>
        </section>

        <section className="agon-legal-section">
          <h2>{t('public.legal.privacyS2Title')}</h2>
          <ul>
            <li>{t('public.legal.privacyS2Item1')}</li>
            <li>{t('public.legal.privacyS2Item2')}</li>
            <li>{t('public.legal.privacyS2Item3')}</li>
            <li>{t('public.legal.privacyS2Item4')}</li>
          </ul>
        </section>

        <section className="agon-legal-section">
          <h2>{t('public.legal.privacyS3Title')}</h2>
          <ul>
            <li>{t('public.legal.privacyS3Item1')}</li>
            <li>{t('public.legal.privacyS3Item2')}</li>
          </ul>
        </section>

        <section className="agon-legal-section">
          <h2>{t('public.legal.privacyS4Title')}</h2>
          <p>
            {t('public.legal.privacyS4Body')}{' '}
            <a
              href="/excluir-conta"
              style={{ color: '#a78bfa' }}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/excluir-conta');
              }}
            >
              /excluir-conta
            </a>
          </p>
          <p>{t('public.legal.privacyS4Retention')}</p>
        </section>

        <section className="agon-legal-section">
          <h2>{t('public.legal.privacyS5Title')}</h2>
          <p>{t('public.legal.privacyS5Controller')}</p>
          <p>{t('public.legal.privacyS5Minors')}</p>
        </section>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => onNavigate('/termos')}
            className="agon-landing-pill agon-landing-pill-outline"
          >
            {t('public.legal.readTermsBtn')}
          </button>
        </div>
      </main>
    </div>
  );
};

export const TermsOfUsePage: React.FC<LegalPageProps> = ({ onNavigate, onOpenApp }) => {
  const { t } = useI18n();
  return (
    <div className="agon-landing-page">
      <LegalHeader onNavigate={onNavigate} onOpenApp={onOpenApp} />

      <main className="agon-legal-main">
        <div>
          <p className="agon-landing-eyebrow" style={{ marginBottom: '12px' }}>
            {t('public.legal.privacyUpdated')}
          </p>
          <h1>{t('public.legal.termsTitle')}</h1>
        </div>

        <section className="agon-legal-section">
          <h2>{t('public.legal.termsS1Title')}</h2>
          <p>{t('public.legal.termsS1Body')}</p>
        </section>

        <section className="agon-legal-section">
          <h2>{t('public.legal.termsS2Title')}</h2>
          <p>{t('public.legal.termsS2Body')}</p>
        </section>

        <section className="agon-legal-section">
          <h2>{t('public.legal.termsS3Title')}</h2>
          <p>{t('public.legal.termsS3Body')}</p>
        </section>

        <section className="agon-legal-section">
          <h2>{t('public.legal.termsS4Title')}</h2>
          <p>{t('public.legal.termsS4Body')}</p>
        </section>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onOpenApp}
            className="agon-landing-pill agon-landing-pill-solid"
          >
            {t('public.legal.openAppBtn')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/privacidade')}
            className="agon-landing-pill agon-landing-pill-outline"
          >
            {t('public.legal.deleteReadPrivacyBtn')}
          </button>
        </div>
      </main>
    </div>
  );
};

export const DeleteAccountPage: React.FC<LegalPageProps> = ({ onNavigate, onOpenApp }) => {
  const { t } = useI18n();
  return (
    <div className="agon-landing-page">
      <LegalHeader onNavigate={onNavigate} onOpenApp={onOpenApp} />

      <main className="agon-legal-main">
        <div>
          <p className="agon-landing-eyebrow" style={{ marginBottom: '12px' }}>
            {t('public.legal.deleteEyebrow')}
          </p>
          <h1>{t('public.legal.deleteTitle')}</h1>
        </div>

        <section className="agon-legal-section">
          <h2>{t('public.legal.deleteS1Title')}</h2>
          <ol>
            <li>{t('public.legal.deleteS1Step1')}</li>
            <li>{t('public.legal.deleteS1Step2')}</li>
            <li>{t('public.legal.deleteS1Step3')}</li>
            <li>{t('public.legal.deleteS1Step4')}</li>
          </ol>
        </section>

        <section className="agon-legal-section">
          <h2>{t('public.legal.deleteS2Title')}</h2>
          <ul>
            <li>{t('public.legal.deleteS2Item1')}</li>
            <li>{t('public.legal.deleteS2Item2')}</li>
            <li>{t('public.legal.deleteS2Item3')}</li>
          </ul>
          <p>{t('public.legal.deleteS2Note')}</p>
        </section>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onOpenApp}
            className="agon-landing-pill agon-landing-pill-solid"
          >
            {t('public.legal.deleteGoAppBtn')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/privacidade')}
            className="agon-landing-pill agon-landing-pill-outline"
          >
            {t('public.legal.deleteReadPrivacyBtn')}
          </button>
        </div>
      </main>
    </div>
  );
};
