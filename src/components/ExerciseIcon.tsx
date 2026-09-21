import React from 'react';

interface ExerciseIconProps {
  category?: 'peito' | 'costas' | 'ombros' | 'bracos' | 'pernas' | 'core';
  equipment?: 'barra' | 'halteres' | 'polia' | 'maquina' | 'peso_corporal' | string;
  size?: number;
  color?: string;
}

export const ExerciseIcon: React.FC<ExerciseIconProps> = ({
  category,
  equipment,
  size = 18,
  color = '#8E95A5'
}) => {
  // 1. Ícones baseados no Equipamento ou Tipo de Exercício
  if (equipment === 'barra') {
    // Barra Olímpica com Anilhas
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="2" y1="12" x2="22" y2="12" />
        <rect x="5" y="7" width="2" height="10" rx="0.5" fill={color} />
        <rect x="7" y="9" width="1" height="6" fill={color} />
        <rect x="17" y="7" width="2" height="10" rx="0.5" fill={color} />
        <rect x="16" y="9" width="1" height="6" fill={color} />
      </svg>
    );
  }

  if (equipment === 'halteres') {
    // Par de Halteres
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 5v14M18 5v14" />
        <rect x="4" y="8" width="4" height="8" rx="1" fill={color} />
        <rect x="16" y="8" width="4" height="8" rx="1" fill={color} />
        <line x1="8" y1="12" x2="16" y2="12" strokeWidth="2.5" />
      </svg>
    );
  }

  if (equipment === 'polia') {
    // Polia / Cabo Cruzado
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="6" r="3" />
        <path d="M12 9v9" />
        <path d="M7 16l5 2 5-2" />
        <circle cx="12" cy="20" r="1.5" fill={color} />
      </svg>
    );
  }

  if (equipment === 'maquina') {
    // Máquina / Leg Press / Banco Guiado
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19h16" />
        <path d="M7 19v-9l6-4 4 3v10" />
        <circle cx="15" cy="5" r="2" />
      </svg>
    );
  }

  if (equipment === 'peso_corporal') {
    // Barra Fixa / Calistenia / Silhueta
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="4" y1="3" x2="20" y2="3" strokeWidth="2.5" />
        <circle cx="12" cy="7" r="2" fill={color} />
        <path d="M8 5l4 4 4-4" />
        <path d="M12 11v6l-2 4M12 17l2 4" />
      </svg>
    );
  }

  // 2. Fallbacks baseados na Categoria Muscular
  if (category === 'pernas') {
    // Agachamento / Silhueta Pernas
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="4" r="2" />
        <path d="M8 8h8l-2 5h-4l-2-5z" fill={color} fillOpacity="0.3" />
        <path d="M9 13l-2 4 1 4M15 13l2 4-1 4" />
      </svg>
    );
  }

  if (category === 'costas') {
    // Puxada / Costas
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 4h12" strokeWidth="2.5" />
        <circle cx="12" cy="8" r="2" />
        <path d="M7 6l5 4 5-4" />
        <path d="M12 12v7" />
      </svg>
    );
  }

  if (category === 'core') {
    // Abdômen / Prancha
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="6" width="16" height="12" rx="2" />
        <line x1="12" y1="6" x2="12" y2="18" />
        <line x1="4" y1="12" x2="20" y2="12" />
      </svg>
    );
  }

  // Padrão: Haltere clássico
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 5v14M18 5v14" />
      <rect x="4" y="8" width="4" height="8" rx="1" fill={color} />
      <rect x="16" y="8" width="4" height="8" rx="1" fill={color} />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  );
};
