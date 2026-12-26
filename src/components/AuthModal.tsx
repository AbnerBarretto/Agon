import React, { useState } from 'react';
import { AgonStorageService } from '../services/storage';
import type { UserProfile } from '../types';
import { ArrowRight } from 'lucide-react';
import logoLight from '../assets/logo-light.png';
import logoDark from '../assets/logo-dark.png';
import { useI18n } from '../i18n';

interface AuthModalProps {
  onSuccess: (user: UserProfile) => void;
  onNavigate?: (path: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onSuccess, onNavigate }) => {
  const { t } = useI18n();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError(t('public.auth.fillEmailPassword'));
      return;
    }

    setIsLoading(true);
    try {
      if (isRegister) {
        if (!name.trim()) {
          setError(t('public.auth.fillName'));
          setIsLoading(false);
          return;
        }
        if (password.length < 8) {
          setError(t('public.auth.passwordMin'));
          setIsLoading(false);
          return;
        }
        if (!acceptedLegal) {
          setError(t('public.auth.consentRequired'));
          setIsLoading(false);
          return;
        }
        const user = await AgonStorageService.registerUserAsync(name.trim(), email.trim(), password);
        onSuccess(user);
      } else {
        const user = await AgonStorageService.loginUserAsync(email.trim(), password);
        onSuccess(user);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Não foi possível acessar sua conta.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      padding: '24px 20px',
      maxWidth: '420px',
      margin: '0 auto',
      width: '100%'
    }}>
      <div style={{ marginBottom: '32px' }}>
        <img
          src={AgonStorageService.getTheme() === 'dark' ? logoDark : logoLight}
          alt="NoxarFit"
          style={{ width: '56px', height: '56px', borderRadius: '14px', objectFit: 'contain', marginBottom: '18px' }}
        />
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.6px', color: 'var(--text-primary)' }}>
          {isRegister ? t('public.auth.registerTab') : 'NoxarFit'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '6px' }}>
          {t('public.auth.subtitle')}
        </p>
      </div>

      {/* Alternador Simples */}
      <div className="segmented-control" style={{ width: '100%', marginBottom: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
        <button
          type="button"
          onClick={() => { setIsRegister(false); setError(null); }}
          className={`segmented-item ${!isRegister ? 'active' : ''}`}
          style={{ padding: '10px' }}
        >
          {t('public.auth.loginTab')}
        </button>
        <button
          type="button"
          onClick={() => { setIsRegister(true); setError(null); }}
          className={`segmented-item ${isRegister ? 'active' : ''}`}
          style={{ padding: '10px' }}
        >
          {t('public.auth.registerTab')}
        </button>
      </div>

      {error && (
        <div style={{
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--accent-crimson)',
          padding: '12px 16px',
          borderRadius: '12px',
          fontSize: '0.86rem',
          fontWeight: 600,
          marginBottom: '18px'
        }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {isRegister && (
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {t('public.auth.nameLabel')}
            </label>
            <input
              type="text"
              placeholder={t('public.auth.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="agon-input"
            />
          </div>
        )}

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
            {t('public.auth.emailLabel')}
          </label>
          <input
            type="email"
            placeholder={t('public.auth.emailPlaceholder')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="agon-input"
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
            {t('public.auth.passwordLabel')}
          </label>
          <input
            type="password"
            placeholder={t('public.auth.passwordPlaceholder')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="agon-input"
          />
        </div>

        {isRegister && (
          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '0.78rem',
              lineHeight: 1.45,
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              marginTop: '4px'
            }}
          >
            <input
              type="checkbox"
              checked={acceptedLegal}
              onChange={(e) => setAcceptedLegal(e.target.checked)}
              aria-label={t('public.auth.consentAria')}
              style={{ marginTop: '2px', accentColor: 'var(--accent-primary)', flexShrink: 0 }}
            />
            <span>
              {t('public.auth.consentPrefix')}{' '}
              <a
                href="/termos"
                style={{ color: 'var(--accent-primary)', textDecoration: 'underline' }}
                onClick={(e) => {
                  if (onNavigate) {
                    e.preventDefault();
                    onNavigate('/termos');
                  }
                }}
              >
                {t('public.auth.consentTermsLink')}
              </a>{' '}
              {t('public.auth.consentAnd')}{' '}
              <a
                href="/privacidade"
                style={{ color: 'var(--accent-primary)', textDecoration: 'underline' }}
                onClick={(e) => {
                  if (onNavigate) {
                    e.preventDefault();
                    onNavigate('/privacidade');
                  }
                }}
              >
                {t('public.auth.consentPrivacyLink')}
              </a>
              .
            </span>
          </label>
        )}

        <button type="submit" disabled={isLoading} className="btn-primary" style={{ marginTop: '10px', opacity: isLoading ? 0.7 : 1 }}>
          <span>{isRegister ? t('public.auth.registerSubmit') : t('public.auth.loginSubmit')}</span>
          <ArrowRight size={18} />
        </button>
      </form>
    </div>
  );
};
