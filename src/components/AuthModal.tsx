import React, { useState } from 'react';
import { AgonStorageService } from '../services/storage';
import type { UserProfile } from '../types';
import { ArrowRight } from 'lucide-react';
import logoLight from '../assets/logo-light.png';
import logoDark from '../assets/logo-dark.png';

interface AuthModalProps {
  onSuccess: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onSuccess }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Preencha seu e-mail e sua senha para continuar.');
      return;
    }

    setIsLoading(true);
    try {
      if (isRegister) {
        if (!name.trim()) {
          setError('Digite seu nome para identificar seus treinos.');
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
          alt="Agon"
          style={{ width: '56px', height: '56px', borderRadius: '14px', objectFit: 'cover', marginBottom: '18px' }}
        />
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.6px', color: 'var(--text-primary)' }}>
          {isRegister ? 'Crie sua conta no Agon' : 'Bem-vindo ao Agon'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '6px' }}>
          {isRegister
            ? 'Seus treinos, cargas e evolução salvos com simplicidade.'
            : 'Acesse seus treinos e continue de onde parou.'}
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
          Entrar
        </button>
        <button
          type="button"
          onClick={() => { setIsRegister(true); setError(null); }}
          className={`segmented-item ${isRegister ? 'active' : ''}`}
          style={{ padding: '10px' }}
        >
          Criar conta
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
              Como quer ser chamado?
            </label>
            <input
              type="text"
              placeholder="Ex: Lucas"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="agon-input"
            />
          </div>
        )}

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
            E-mail
          </label>
          <input
            type="email"
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="agon-input"
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
            Senha
          </label>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="agon-input"
          />
        </div>

        <button type="submit" disabled={isLoading} className="btn-primary" style={{ marginTop: '10px', opacity: isLoading ? 0.7 : 1 }}>
          <span>{isLoading ? 'Entrando...' : isRegister ? 'Criar conta e começar' : 'Entrar no Agon'}</span>
          <ArrowRight size={18} />
        </button>
      </form>
    </div>
  );
};
