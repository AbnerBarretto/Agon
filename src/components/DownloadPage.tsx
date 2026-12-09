import React, { useState, useEffect } from 'react';
import { Download, ArrowUpRight, Check, Smartphone } from 'lucide-react';
import { AgonStorageService } from '../services/storage';
import logoLight from '../assets/logo-light.png';
import logoDark from '../assets/logo-dark.png';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface DownloadPageProps {
  onOpenApp: () => void;
}

export const DownloadPage: React.FC<DownloadPageProps> = ({ onOpenApp }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });
  const [platform, setPlatform] = useState<'android' | 'ios'>(() => {
    if (typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent)) {
      return 'ios';
    }
    return 'android';
  });
  const [showManualSteps, setShowManualSteps] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }

    setShowManualSteps(true);
  };

  return (
    <div style={{
      minHeight: '100vh',
      maxWidth: '580px',
      margin: '0 auto',
      padding: '32px 24px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      gap: '48px'
    }}>
      {/* Topo */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img
            src={AgonStorageService.getTheme() === 'dark' ? logoDark : logoLight}
            alt="Agon"
            style={{ width: '36px', height: '36px', borderRadius: '10px', objectFit: 'cover' }}
          />
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.3px' }}>
            Agon
          </span>
        </div>

        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
          App Web & Mobile
        </span>
      </header>

      {/* Conteúdo Central */}
      <main style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
        <div>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(2.1rem, 6vw, 2.9rem)',
            fontWeight: 900,
            lineHeight: 1.05,
            letterSpacing: '-1px',
            color: 'var(--text-primary)'
          }}>
            Seu treino, direto ao ponto.
          </h1>
          <p style={{
            fontSize: '1rem',
            lineHeight: 1.55,
            color: 'var(--text-secondary)',
            marginTop: '14px',
            maxWidth: '44ch'
          }}>
            Instale o Agon direto no celular sem precisar de loja de aplicativos. Funciona offline na academia e sincroniza na nuvem.
          </p>
        </div>

        {/* Botões Principais */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {isInstalled ? (
            <button type="button" onClick={onOpenApp} className="btn-primary">
              <Check size={18} />
              <span>Agon instalado • Entrar</span>
            </button>
          ) : (
            <button type="button" onClick={handleInstallClick} className="btn-primary">
              <Download size={18} />
              <span>Instalar aplicativo</span>
            </button>
          )}

          <button type="button" onClick={onOpenApp} className="btn-secondary">
            <span>Já instalei / Entrar</span>
            <ArrowUpRight size={17} />
          </button>
        </div>

        {/* Passo a passo (exibido automaticamente se o navegador não abrir popup nativo) */}
        {(showManualSteps || !deferredPrompt) && !isInstalled && (
          <section className="surface-block" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Smartphone size={16} />
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>
                  {showManualSteps ? 'Finalize em 2 toques no seu navegador:' : 'Instalação rápida no celular'}
                </strong>
              </div>

              <div className="segmented-control" style={{ backgroundColor: 'var(--bg-primary)' }}>
                <button
                  type="button"
                  onClick={() => setPlatform('android')}
                  className={`segmented-item ${platform === 'android' ? 'active' : ''}`}
                  style={{ padding: '5px 12px', fontSize: '0.76rem' }}
                >
                  Android
                </button>
                <button
                  type="button"
                  onClick={() => setPlatform('ios')}
                  className={`segmented-item ${platform === 'ios' ? 'active' : ''}`}
                  style={{ padding: '5px 12px', fontSize: '0.76rem' }}
                >
                  iPhone
                </button>
              </div>
            </div>

            {platform === 'android' ? (
              <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <li><strong style={{ color: 'var(--text-primary)' }}>1.</strong> No Chrome, toque no menu <strong style={{ color: 'var(--text-primary)' }}>⋮</strong> (canto superior direito).</li>
                <li><strong style={{ color: 'var(--text-primary)' }}>2.</strong> Toque em <strong style={{ color: 'var(--text-primary)' }}>Instalar aplicativo</strong> ou <strong style={{ color: 'var(--text-primary)' }}>Adicionar à tela inicial</strong>.</li>
              </ol>
            ) : (
              <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <li><strong style={{ color: 'var(--text-primary)' }}>1.</strong> No Safari, toque no botão <strong style={{ color: 'var(--text-primary)' }}>Compartilhar</strong> na barra inferior.</li>
                <li><strong style={{ color: 'var(--text-primary)' }}>2.</strong> Role e toque em <strong style={{ color: 'var(--text-primary)' }}>Adicionar à Tela de Início</strong>.</li>
              </ol>
            )}
          </section>
        )}
      </main>

      <footer style={{
        paddingTop: '18px',
        borderTop: '1px solid var(--divider)',
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: '0.8rem',
        color: 'var(--text-muted)'
      }}>
        <span>Agon</span>
        <span>Offline-first • Sync automático</span>
      </footer>
    </div>
  );
};
