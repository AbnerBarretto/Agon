import React from 'react';
import runningPng from '../assets/running.png';
import bicyclePng from '../assets/bicycle.png';

interface CardioIconProps {
  type?: string;
  name?: string;
  size?: number;
  color?: string;
}

export const CardioIcon: React.FC<CardioIconProps> = ({
  type = '',
  name = '',
  size = 20,
  color = '#00E676'
}) => {
  const norm = `${type} ${name}`.toLowerCase();

  // Helper para renderizar PNGs do Flaticon monocromáticos preservando a cor configurada (verde #00E676)
  const renderPngMask = (src: string, label: string) => (
    <span
      role="img"
      aria-label={label}
      style={{
        display: 'inline-block',
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: color,
        WebkitMaskImage: `url(${src})`,
        maskImage: `url(${src})`,
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        verticalAlign: 'middle',
        flexShrink: 0
      }}
    />
  );

  // 1. Corrida / Esteira / Caminhada (Flaticon running.png)
  if (norm.includes('esteira') || norm.includes('corr') || norm.includes('run') || norm.includes('caminh') || norm.includes('trot')) {
    return renderPngMask(runningPng, 'Corrida');
  }

  // 2. Bicicleta Ergométrica / Ciclismo (Flaticon bicycle.png)
  if (norm.includes('bici') || norm.includes('bike') || norm.includes('cicl') || norm.includes('pedal')) {
    return renderPngMask(bicyclePng, 'Bicicleta');
  }

  // 3. Simulador de Escada / Stairmaster (Flaticon Stairs Climber)
  if (norm.includes('escada') || norm.includes('stair') || norm.includes('degrau') || norm.includes('step')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {/* Degraus da Escada */}
        <path d="M4 20h4v-4h4v-4h4V8h4" />
        {/* Atleta subindo */}
        <circle cx="10" cy="5" r="1.8" fill={color} />
        <path d="M7 13l2.5-4 2.5 1 2-2.5" />
      </svg>
    );
  }

  // 4. Elíptico / Transport (Flaticon Elliptical Trainer)
  if (norm.includes('elip') || norm.includes('transport')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="18" rx="8" ry="3" />
        <path d="M7 16V6l3 3" />
        <path d="M17 16V6l-3 3" />
        <circle cx="12" cy="4.5" r="1.8" fill={color} />
      </svg>
    );
  }

  // 5. Remo Seco / Rowing Machine (Flaticon Rowing)
  if (norm.includes('remo') || norm.includes('row')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 19h18" strokeWidth="2" />
        <circle cx="17" cy="6" r="2" fill={color} />
        <path d="M7 19l3-6 4 1 3-5" />
        <path d="M6 13l6-2" />
      </svg>
    );
  }

  // 6. Pular Corda (Flaticon Jump Rope)
  if (norm.includes('corda') || norm.includes('jump') || norm.includes('rope')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="6.5" r="2" fill={color} />
        <path d="M12 8.5v5.5l-2 3M12 14l2 3" />
        <path d="M4 14c0-6 3.5-11 8-11s8 5 8 11" strokeDasharray="2 2" strokeOpacity="0.8" />
        <line x1="3" y1="13" x2="3" y2="17" strokeWidth="2.5" />
        <line x1="21" y1="13" x2="21" y2="17" strokeWidth="2.5" />
      </svg>
    );
  }

  // 7. Geral / Outros Atividades Aeróbicas (Flaticon Heart Rate / Pulse)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      <path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h4.27" />
    </svg>
  );
};
