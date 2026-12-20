import React, { useEffect, useRef, useState } from 'react';
import { Activity, CloudOff, Dumbbell, Smartphone, Timer } from 'lucide-react';
import logoDark from '../assets/logo-dark.png';
import { useHistoryLayer } from '../utils/historyStack';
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
            aria-label="Agon"
          >
            <img src={logoDark} alt="" className="agon-landing-brand-icon" />
            <span className="agon-landing-wordmark">Agon</span>
          </button>

          <nav className="agon-landing-nav" aria-label="Links principais">
            <a
              href="/privacidade"
              className="agon-landing-nav-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacidade');
              }}
            >
              Privacidade
            </a>
            <button
              type="button"
              onClick={onOpenApp}
              className="agon-landing-pill agon-landing-pill-solid"
              style={{ padding: '9px 20px', fontSize: '0.88rem' }}
            >
              {isLoggedIn ? 'Continuar treino' : 'Entrar'}
            </button>
          </nav>
        </div>
      </header>

      <main className="agon-landing-hero">
        <div className="agon-landing-hero-content">
          <div className="agon-landing-heading-group">
            <p className="agon-landing-eyebrow">
              <Smartphone size={14} />
              <span>Web App &amp; Android</span>
            </p>
            <h1 className="agon-landing-title">
              Treine com Foco.
              <br />
              <span className="agon-landing-title-accent">
                Registre, Evolua, Controle &amp; Supere.
              </span>
            </h1>
            <p className="agon-landing-subtitle">
              Seu aplicativo minimalista de academia. Registre séries, cargas e evolução muscular
              em segundos — funciona 100% offline na academia e sincroniza automaticamente na nuvem
              quando você volta a ter internet.
            </p>
          </div>

          <div className="agon-landing-actions">
            <button
              type="button"
              onClick={onOpenApp}
              className="agon-landing-pill agon-landing-pill-outline"
            >
              {isLoggedIn ? 'Abrir meu Agon' : 'Abrir Web App'}
            </button>

            <button
              type="button"
              onClick={handleDownloadClick}
              className="agon-landing-pill agon-landing-pill-solid"
            >
              {PLAY_STORE_URL ? 'Baixar no Android' : 'Instalar App'}
            </button>
          </div>
        </div>
      </main>

      <section className="agon-landing-features" aria-label="Recursos do Agon">
        <article className="agon-landing-feature-card">
          <span className="agon-landing-feature-icon" aria-hidden="true">
            <Dumbbell size={18} />
          </span>
          <h2>Memória de Cargas</h2>
          <p>Suas últimas cargas e repetições já vêm preenchidas para você superar o treino anterior.</p>
        </article>

        <article className="agon-landing-feature-card">
          <span className="agon-landing-feature-icon" aria-hidden="true">
            <Activity size={18} />
          </span>
          <h2>Mapa Muscular 2D</h2>
          <p>Visualize os grupos musculares trabalhados e acompanhe volume e tonelagem da semana.</p>
        </article>

        <article className="agon-landing-feature-card">
          <span className="agon-landing-feature-icon" aria-hidden="true">
            <Timer size={18} />
          </span>
          <h2>Timer de Descanso</h2>
          <p>Contagem regressiva automática após cada série, precisa mesmo com a tela bloqueada.</p>
        </article>

        <article className="agon-landing-feature-card">
          <span className="agon-landing-feature-icon" aria-hidden="true">
            <CloudOff size={18} />
          </span>
          <h2>Offline-First + Nuvem</h2>
          <p>Treine sem sinal no subsolo da academia; seus dados sincronizam automaticamente depois.</p>
        </article>
      </section>

      <footer className="agon-landing-footer">
        <div className="agon-landing-footer-inner">
          <span>© {new Date().getFullYear()} Agon • Aplicativo de Treino Minimalista</span>
          <div className="agon-landing-footer-links">
            <a
              href="/app"
              onClick={(e) => {
                e.preventDefault();
                onOpenApp();
              }}
            >
              Web App
            </a>
            <a
              href="/privacidade"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacidade');
              }}
            >
              Política de Privacidade
            </a>
            <a
              href="/excluir-conta"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/excluir-conta');
              }}
            >
              Excluir Conta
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
            Instalar o Agon
          </h1>
          <p className="agon-install-dialog-desc">
            No <strong>Android / Chrome</strong>, toque no menu <strong>⋮</strong> e escolha{' '}
            <strong>Instalar aplicativo</strong>. No <strong>iPhone (Safari)</strong>, toque em{' '}
            <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.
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
              Abrir Agon agora
            </button>
            <button
              type="button"
              autoFocus
              onClick={closeInstallDialog}
              className="agon-landing-pill agon-landing-pill-outline agon-install-dialog-btn"
            >
              Fechar
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
};
