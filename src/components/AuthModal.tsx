import React, { useState } from 'react';
import { SupabaseSyncService } from '../services/supabaseSyncService';
import type { UserProfile } from '../types';
import { Shield, Lock, Mail, User, ArrowRight, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      setError('Por favor, preencha o e-mail e a senha.');
      return;
    }

    setIsLoading(true);

    try {
      if (isRegister) {
        if (!name.trim()) {
          setError('Por favor, informe seu nome ou apelido de treino.');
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
        // Realiza a autenticação com as credenciais informadas no Supabase
        const user = await SupabaseSyncService.loginUser(cleanEmail, password);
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
        setError('Ocorreu um erro ao processar sua solicitação.');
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
    <div className="modal-overlay" style={{ alignItems: 'center', padding: '16px' }}>
      <div 
        className="modal-content agon-card glow-card" 
        style={{ 
          maxWidth: '420px', 
          margin: 'auto', 
          borderRadius: '24px',
          border: '1px solid rgba(79, 134, 247, 0.3)',
          padding: '28px 24px',
          boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6)'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <img 
            src="/app-icon.png" 
            alt="Agon Logo" 
            style={{ width: '64px', height: '64px', borderRadius: '16px', marginBottom: '12px', boxShadow: '0 6px 20px rgba(0,0,0,0.5)' }} 
          />
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '1px', margin: 0, color: '#FFFFFF' }}>
            AGON
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', marginTop: '6px' }}>
            {isRegister ? 'Crie seu perfil e comece a registrar seus treinos.' : 'Entre na arena e domine seus limites.'}
          </p>
        </div>

        {/* Alternador de Abas: Entrar vs Criar Conta */}
        <div style={{ display: 'flex', background: 'var(--bg-primary)', padding: '4px', borderRadius: '12px', marginBottom: '18px', border: '1px solid var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => handleSwitchTab(false)}
            style={{
              flex: 1,
              padding: '9px',
              border: 'none',
              borderRadius: '8px',
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              background: !isRegister ? 'var(--accent-blue)' : 'transparent',
              color: !isRegister ? '#FFFFFF' : 'var(--text-muted)',
              transition: 'all 0.2s ease'
            }}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab(true)}
            style={{
              flex: 1,
              padding: '9px',
              border: 'none',
              borderRadius: '8px',
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              background: isRegister ? 'var(--accent-blue)' : 'transparent',
              color: isRegister ? '#FFFFFF' : 'var(--text-muted)',
              transition: 'all 0.2s ease'
            }}
          >
            Criar Conta
          </button>
        </div>

        {/* Feedback de Sucesso (após cadastrar, ao ir para a tela de login) */}
        {successMessage && (
          <div style={{
            background: 'rgba(16, 185, 129, 0.14)',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            color: '#34D399',
            padding: '11px 14px',
            borderRadius: '12px',
            fontSize: '0.84rem',
            fontWeight: 600,
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            lineHeight: 1.3
          }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Mensagem de Erro de Validação ou Credenciais */}
        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.14)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#F87171',
            padding: '11px 14px',
            borderRadius: '12px',
            fontSize: '0.84rem',
            fontWeight: 600,
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            lineHeight: 1.3
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Campo Nome (Apenas Cadastro) */}
          {isRegister && (
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Nome ou Apelido de Treino
              </label>
              <div style={{ position: 'relative' }}>
                <User size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '13px' }} />
                <input
                  type="text"
                  placeholder="Ex: Alex Silva"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="agon-input"
                  style={{ paddingLeft: '38px', width: '100%', boxSizing: 'border-box' }}
                  required
                />
              </div>
            </div>
          )}

          {/* Campo E-mail */}
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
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
                style={{ paddingLeft: '38px', width: '100%', boxSizing: 'border-box' }}
                required
              />
            </div>
          </div>

          {/* Campo Senha */}
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Senha
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '13px' }} />
              <input
                type="password"
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="agon-input"
                style={{ paddingLeft: '38px', width: '100%', boxSizing: 'border-box' }}
                required
              />
            </div>
          </div>

          {/* Campo Confirmar Senha (Apenas Cadastro) */}
          {isRegister && (
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Confirmar Senha
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '13px' }} />
                <input
                  type="password"
                  placeholder="Repita sua senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="agon-input"
                  style={{ paddingLeft: '38px', width: '100%', boxSizing: 'border-box' }}
                  required
                />
              </div>
            </div>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="btn-primary" 
            style={{ 
              marginTop: '6px',
              padding: '13px 20px',
              fontFamily: 'var(--font-display)',
              fontSize: '0.92rem',
              fontWeight: 800,
              letterSpacing: '0.5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              opacity: isLoading ? 0.7 : 1,
              cursor: isLoading ? 'not-allowed' : 'pointer'
            }}
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Processando na nuvem...</span>
              </>
            ) : (
              <>
                <span>{isRegister ? 'Finalizar Cadastro' : 'Acessar Treinos'}</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>

          {/* Opção Rápida: Acesso Local / Convidado */}
          <button
            type="button"
            onClick={() => {
              const guestUser: UserProfile = {
                id: 'local-athlete',
                name: 'Atleta Agon',
                email: 'atleta@agon.app',
                currentStreakDays: 3,
                highestStreakDays: 7,
                missesThisWeek: 0,
                currentWeekNumber: 38,
                currentYear: 2026,
                createdAt: new Date().toISOString()
              };
              localStorage.setItem('agon_current_user', JSON.stringify(guestUser));
              onSuccess(guestUser);
            }}
            style={{
              width: '100%',
              marginTop: '10px',
              padding: '11px 16px',
              backgroundColor: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '12px',
              color: 'var(--text-secondary)',
              fontSize: '0.84rem',
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#FFFFFF';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.25)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--text-secondary)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            }}
          >
            Entrar no Modo Local / Offline
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', marginTop: '18px', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
          <Shield size={14} />
          <span>Autenticação segura e dados preservados</span>
        </div>
      </div>
    </div>
  );
};
