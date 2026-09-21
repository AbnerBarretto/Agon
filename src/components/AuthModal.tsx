import React, { useState } from 'react';
import { AgonStorageService } from '../services/storage';
import type { UserProfile } from '../types';
import { Shield, Lock, Mail, User, ArrowRight } from 'lucide-react';

interface AuthModalProps {
  onSuccess: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onSuccess }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Por favor, preencha o e-mail e a senha.');
      return;
    }

    try {
      if (isRegister) {
        if (!name.trim()) {
          setError('Por favor, digite seu nome ou apelido de treino.');
          return;
        }
        const user = AgonStorageService.registerUser(name.trim(), email.trim(), password);
        onSuccess(user);
      } else {
        const user = AgonStorageService.loginUser(email.trim(), password);
        onSuccess(user);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Ocorreu um erro ao processar sua solicitação.');
      }
    }
  };

  return (
    <div className="modal-overlay" style={{ alignItems: 'center', padding: '16px' }}>
      <div 
        className="modal-content agon-card glow-card" 
        style={{ 
          maxWidth: '400px', 
          margin: 'auto', 
          borderRadius: '24px',
          border: '1px solid rgba(255, 51, 75, 0.3)',
          padding: '28px 24px'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <img 
            src="/app-icon.png" 
            alt="Agon Logo" 
            style={{ width: '64px', height: '64px', borderRadius: '16px', marginBottom: '12px', boxShadow: '0 6px 20px rgba(0,0,0,0.5)' }} 
          />
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '1px' }}>
            AGON
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
            Entre na arena e domine seus limites.
          </p>
        </div>

        {/* Alternador de Abas */}
        <div style={{ display: 'flex', background: 'var(--bg-primary)', padding: '4px', borderRadius: '12px', marginBottom: '20px', border: '1px solid var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => { setIsRegister(false); setError(null); }}
            style={{
              flex: 1,
              padding: '8px',
              border: 'none',
              borderRadius: '8px',
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
              fontSize: '0.88rem',
              cursor: 'pointer',
              background: !isRegister ? 'var(--bg-tertiary)' : 'transparent',
              color: !isRegister ? '#FFFFFF' : 'var(--text-muted)',
              transition: 'all 0.2s ease'
            }}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => { setIsRegister(true); setError(null); }}
            style={{
              flex: 1,
              padding: '8px',
              border: 'none',
              borderRadius: '8px',
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
              fontSize: '0.88rem',
              cursor: 'pointer',
              background: isRegister ? 'var(--bg-tertiary)' : 'transparent',
              color: isRegister ? '#FFFFFF' : 'var(--text-muted)',
              transition: 'all 0.2s ease'
            }}
          >
            Criar Conta
          </button>
        </div>

        {error && (
          <div style={{
            background: 'rgba(255, 51, 75, 0.15)',
            border: '1px solid rgba(255, 51, 75, 0.3)',
            color: '#FF667B',
            padding: '10px 14px',
            borderRadius: '10px',
            fontSize: '0.82rem',
            marginBottom: '16px'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {isRegister && (
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>
                Nome ou Guerreiro(a)
              </label>
              <div style={{ position: 'relative' }}>
                <User size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '13px' }} />
                <input
                  type="text"
                  placeholder="Ex: Alex Silva"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="agon-input"
                  style={{ paddingLeft: '38px' }}
                />
              </div>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>
              E-mail
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '13px' }} />
              <input
                type="email"
                placeholder="seuemail@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="agon-input"
                style={{ paddingLeft: '38px' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>
              Senha
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '13px' }} />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="agon-input"
                style={{ paddingLeft: '38px' }}
              />
            </div>
          </div>

          <button type="submit" className="btn-primary" style={{ marginTop: '8px' }}>
            {isRegister ? 'Criar Perfil e Começar' : 'Acessar Treinos'}
            <ArrowRight size={18} />
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', marginTop: '20px', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
          <Shield size={14} />
          <span>Sincronização offline-first garantida</span>
        </div>
      </div>
    </div>
  );
};
