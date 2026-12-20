import React from 'react';
import { ArrowLeft } from 'lucide-react';
import logoDark from '../assets/logo-dark.png';
import './LandingPage.css';

interface LegalPageProps {
  onNavigate: (path: string) => void;
  onOpenApp: () => void;
}

const LegalHeader: React.FC<LegalPageProps> = ({ onNavigate, onOpenApp }) => (
  <header className="agon-landing-header">
    <div className="agon-landing-header-inner">
      <button
        type="button"
        className="agon-landing-brand"
        onClick={() => onNavigate('/')}
        aria-label="Voltar para o início do Agon"
      >
        <img src={logoDark} alt="" className="agon-landing-brand-icon" />
        <span className="agon-landing-wordmark">Agon</span>
      </button>

      <div className="agon-landing-nav">
        <button
          type="button"
          className="agon-landing-nav-link"
          onClick={() => onNavigate('/')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={15} />
          <span>Início</span>
        </button>
        <button
          type="button"
          onClick={onOpenApp}
          className="agon-landing-pill agon-landing-pill-solid"
          style={{ padding: '9px 18px', fontSize: '0.86rem' }}
        >
          Abrir App
        </button>
      </div>
    </div>
  </header>
);

export const PrivacyPolicyPage: React.FC<LegalPageProps> = ({ onNavigate, onOpenApp }) => {
  return (
    <div className="agon-landing-page">
      <LegalHeader onNavigate={onNavigate} onOpenApp={onOpenApp} />

      <main className="agon-legal-main">
        <div>
          <p className="agon-landing-eyebrow" style={{ marginBottom: '12px' }}>
            Última atualização: Dezembro de 2026
          </p>
          <h1>Política de Privacidade — Agon</h1>
        </div>

        <section className="agon-legal-section">
          <h2>1. Dados que coletamos</h2>
          <p>
            O aplicativo <strong>Agon</strong> coleta apenas os dados estritamente necessários para
            fornecer o registro de treinos e a sincronização em nuvem entre seus dispositivos:
          </p>
          <ul>
            <li><strong>Dados de conta:</strong> nome e endereço de e-mail usados na autenticação.</li>
            <li><strong>Dados de treino:</strong> rotinas criadas, exercícios personalizados, sessões concluídas, cargas, repetições, anotações e histórico opcional de peso corporal.</li>
          </ul>
        </section>

        <section className="agon-legal-section">
          <h2>2. Como armazenamos e protegemos seus dados</h2>
          <ul>
            <li>Os dados ficam armazenados localmente no seu dispositivo (<code>localStorage</code> e <code>IndexedDB</code>) para funcionamento 100% offline.</li>
            <li>Quando conectado à internet com conta ativa, os dados são sincronizados via HTTPS com banco de dados protegido por autenticação e isolamento por usuário (Row Level Security — RLS) na infraestrutura Supabase.</li>
            <li><strong>Não vendemos, alugamos nem compartilhamos</strong> seus dados pessoais com terceiros ou redes de anúncios.</li>
          </ul>
        </section>

        <section className="agon-legal-section">
          <h2>3. Permissões do aplicativo Android</h2>
          <ul>
            <li><strong>Notificações (opcional):</strong> usada exclusivamente para avisar o término do cronômetro de descanso entre séries.</li>
            <li><strong>Vibração (Haptics):</strong> usada para retorno tátil ao concluir séries e encerrar o descanso.</li>
          </ul>
        </section>

        <section className="agon-legal-section">
          <h2>4. Seus direitos e exclusão de conta</h2>
          <p>
            Você pode exportar um backup em JSON ou excluir permanentemente sua conta e todos os
            seus dados a qualquer momento direto pelo app (aba <strong>Evolução → Dados e conta → Excluir minha conta</strong>)
            ou seguindo as instruções em{' '}
            <a
              href="/excluir-conta"
              style={{ color: '#a78bfa' }}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/excluir-conta');
              }}
            >
              /excluir-conta
            </a>.
          </p>
        </section>
      </main>
    </div>
  );
};

export const DeleteAccountPage: React.FC<LegalPageProps> = ({ onNavigate, onOpenApp }) => {
  return (
    <div className="agon-landing-page">
      <LegalHeader onNavigate={onNavigate} onOpenApp={onOpenApp} />

      <main className="agon-legal-main">
        <div>
          <p className="agon-landing-eyebrow" style={{ marginBottom: '12px' }}>
            Controle dos seus dados
          </p>
          <h1>Exclusão de Conta e Dados — Agon</h1>
        </div>

        <section className="agon-legal-section">
          <h2>Como excluir sua conta imediatamente pelo aplicativo</h2>
          <ol>
            <li>Abra o <strong>Agon</strong> (no Android ou pelo Web App) e faça login na sua conta.</li>
            <li>Acesse a aba <strong>Evolução</strong> na barra inferior.</li>
            <li>Role até a seção <strong>Dados e conta</strong>.</li>
            <li>Toque em <strong>Excluir minha conta</strong> e confirme a ação.</li>
          </ol>
        </section>

        <section className="agon-legal-section">
          <h2>O que é removido permanentemente</h2>
          <ul>
            <li>Seu perfil (nome, e-mail e credenciais de autenticação).</li>
            <li>Todas as suas rotinas de treino, histórico de sessões, registros de peso corporal e exercícios personalizados sincronizados na nuvem.</li>
            <li>Os dados salvos em cache local (<code>localStorage</code> e <code>IndexedDB</code>) no dispositivo atual.</li>
          </ul>
          <p>
            A exclusão na nuvem é processada de forma imediata e irreversível. Caso queira guardar
            uma cópia antes de apagar, use o botão <strong>Exportar dados</strong> na mesma tela.
          </p>
        </section>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onOpenApp}
            className="agon-landing-pill agon-landing-pill-solid"
          >
            Ir para o App para excluir conta
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/privacidade')}
            className="agon-landing-pill agon-landing-pill-outline"
          >
            Ler Política de Privacidade
          </button>
        </div>
      </main>
    </div>
  );
};
