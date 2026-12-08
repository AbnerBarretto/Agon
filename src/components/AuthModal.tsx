import React, { useState } from 'react';
import { SupabaseSyncService } from '../services/supabaseSyncService';
import type { UserProfile } from '../types';
import { ArrowRight } from 'lucide-react';

interface AuthModalProps {
  onSuccess: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onSuccess }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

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
        if (password.length < 6) {
          setError('A senha deve conter no mínimo 6 caracteres.');
          setIsLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('As senhas digitadas não coincidem. Verifique e tente novamente.');
          setIsLoading(false);
          return;
        }

        // Realiza o cadastro na nuvem (Supabase Auth) e salva metadados
        const newUser = await SupabaseSyncService.registerUser(name.trim(), cleanEmail, password);

        // Login automático imediato: grava no aplicativo e inicia a sessão
        onSuccess(newUser);
      } else {
        const user = await AgonStorageService.loginUserAsync(email.trim(), password);
        onSuccess(user);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        const msg = err.message.toLowerCase();
        if (msg.includes('rate limit') || msg.includes('over_email_send_rate_limit')) {
          setError('Limite de envio de e-mails atingido pelo Supabase. Desmarque a opção "Confirm email" em Authentication -> Providers -> Email no painel do Supabase para cadastros ilimitados instantâneos.');
        } else {
          setError(err.message);
        }
      } else {
        setError('Não foi possível acessar sua conta.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwitchTab = (toRegister: boolean) => {
    setIsRegister(toRegister);
    setError(null);
    setSuccessMessage(null);
    setPassword('');
    setConfirmPassword('');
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
        <div className="agon-brand-mark" style={{ width: '44px', height: '44px', fontSize: '1.35rem', borderRadius: '12px', marginBottom: '20px' }}>
          A
        </div>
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
