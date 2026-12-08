import React, { useState, useEffect } from 'react';
import { Download, X, Smartphone, Share } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const PwaInstallBanner: React.FC = () => {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    // 1. Verificar se já está instalado (standalone)
    const checkStandalone = 
      window.matchMedia('(display-mode: standalone)').matches || 
      (window.navigator as any).standalone === true;
    
    setIsStandalone(checkStandalone);

    // 2. Verificar se foi descartado recentemente
    const dismissedTime = localStorage.getItem('agon_pwa_dismissed');
    if (dismissedTime && Date.now() - parseInt(dismissedTime, 10) < 24 * 60 * 60 * 1000) {
      setIsDismissed(true);
    }

    // 3. Detectar iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent) && !(window as any).MSStream;
    setIsIos(isAppleDevice);

    // 4. Capturar evento de instalação em Chromium (Android/Chrome/Edge)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
      }
    } else if (isIos) {
      setShowIosGuide(true);
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem('agon_pwa_dismissed', Date.now().toString());
  };

  // Se já estiver instalado como PWA ou descartado e não houver prompt nem iOS, não exibe
  if (isStandalone || isDismissed) {
    return null;
  }

  // Só exibe se houver suporte a prompt ou for dispositivo móvel
  if (!installPrompt && !isIos) {
    return null;
  }

  return (
    <>
      <div className="pwa-install-banner">
        <div className="pwa-banner-content">
          <div className="pwa-banner-icon">
            <Smartphone size={20} color="#2979FF" />
          </div>
          <div className="pwa-banner-text">
            <span className="pwa-banner-title">Instalar Agon no Celular</span>
            <span className="pwa-banner-subtitle">Use como aplicativo nativo em tela cheia</span>
          </div>
        </div>

        <div className="pwa-banner-actions">
          <button onClick={handleInstallClick} className="btn-pwa-install">
            <Download size={15} />
            <span>Instalar</span>
          </button>
          <button onClick={handleDismiss} className="btn-pwa-close" title="Fechar aviso">
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Modal Guia para iPhone / iOS */}
      {showIosGuide && (
        <div className="modal-overlay" onClick={() => setShowIosGuide(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Smartphone size={22} color="var(--accent-blue)" />
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 800, color: '#fff', margin: 0 }}>
                  Instalar no iPhone / iPad
                </h3>
              </div>
              <button 
                onClick={() => setShowIosGuide(false)} 
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '20px' }}>
              Para instalar o Agon no seu iOS como um aplicativo nativo:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '12px 14px', borderRadius: '10px' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--accent-blue)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem' }}>1</div>
                <div style={{ fontSize: '0.85rem', color: '#fff' }}>
                  No Safari, toque no botão <strong>Compartilhar</strong> <Share size={14} style={{ display: 'inline', verticalAlign: 'middle', margin: '0 2px' }} /> na barra inferior.
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '12px 14px', borderRadius: '10px' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--accent-blue)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem' }}>2</div>
                <div style={{ fontSize: '0.85rem', color: '#fff' }}>
                  Role para baixo e selecione <strong>"Adicionar à Tela de Início"</strong>.
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '12px 14px', borderRadius: '10px' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--accent-blue)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem' }}>3</div>
                <div style={{ fontSize: '0.85rem', color: '#fff' }}>
                  Toque em <strong>"Adicionar"</strong> no canto superior direito. Pronto!
                </div>
              </div>
            </div>

            <button onClick={() => setShowIosGuide(false)} className="btn-primary">
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
