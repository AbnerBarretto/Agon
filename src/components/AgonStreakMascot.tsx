import React from 'react';

export type StreakMascotMood = 'on_fire' | 'sad' | 'urgent';

interface AgonStreakMascotProps {
  mood: StreakMascotMood;
  size?: number;
  className?: string;
}

/**
 * Animated Grok-inspired minimalist companion bot shaped as an Olympic gym weight plate.
 * - `on_fire`: joyful glowing LED eyes + animated flame aura (Progress tab)
 * - `sad`: drooping puppy-bot LED eyes + gentle wobble (Workout tab floating nudge)
 * - `urgent`: worried crimson-amber LED eyes + animated sweat drop (last-chance alert)
 */
export const AgonStreakMascot: React.FC<AgonStreakMascotProps> = ({
  mood,
  size = 64,
  className = ''
}) => {
  const isOnFire = mood === 'on_fire';
  const isUrgent = mood === 'urgent';

  const glowColor = isOnFire ? '#F97316' : isUrgent ? '#EF4444' : '#F59E0B';
  const eyeColor = isOnFire ? '#FDE047' : isUrgent ? '#FCA5A5' : '#FDE68A';
  const rimAccent = isOnFire ? '#FB923C' : isUrgent ? '#EF4444' : '#A1A1AA';
  const motionClass = isOnFire
    ? 'agon-mascot-float'
    : isUrgent
      ? 'agon-mascot-urgent'
      : 'agon-mascot-wobble';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${motionClass} ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`agon-plate-bg-${mood}`} cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#2B2B34" />
          <stop offset="65%" stopColor="#16161B" />
          <stop offset="100%" stopColor="#0D0D11" />
        </radialGradient>
        <linearGradient id={`agon-flame-grad-${mood}`} x1="48" y1="6" x2="48" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
        <linearGradient id={`agon-orbit-grad-${mood}`} x1="12" y1="80" x2="86" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={rimAccent} stopOpacity="0.15" />
          <stop offset="50%" stopColor={rimAccent} stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.85" />
        </linearGradient>
      </defs>

      {/* Aura de chamas atrás da anilha (somente no estado on_fire) */}
      {isOnFire && (
        <g className="agon-mascot-flame">
          <path
            d="M48 5C54 15 62 18 65 29C69 25 72 28 71 36C78 44 76 58 68 65C56 75 40 75 28 65C20 58 18 44 25 36C24 28 27 25 31 29C34 18 42 15 48 5Z"
            fill={`url(#agon-flame-grad-${mood})`}
            opacity="0.92"
          />
          <path
            d="M48 13C52 20 58 24 59 33C64 38 63 50 56 56C49 62 47 62 40 56C33 50 32 38 37 33C38 24 44 20 48 13Z"
            fill="#FEF08A"
            opacity="0.55"
          />
        </g>
      )}

      {/* Halo sutil de pulso no estado urgente */}
      {isUrgent && (
        <circle
          cx="48"
          cy="52"
          r="35"
          stroke="#EF4444"
          strokeWidth="2"
          strokeDasharray="6 5"
          opacity="0.65"
          className="agon-mascot-pulse"
        />
      )}

      {/* Corpo principal: Anilha Olímpica (Bot estilo Grok) */}
      <circle
        cx="48"
        cy="52"
        r="31"
        fill={`url(#agon-plate-bg-${mood})`}
        stroke="#32323D"
        strokeWidth="2.5"
      />

      {/* Aro interno rebaixado da anilha */}
      <circle
        cx="48"
        cy="52"
        r="25"
        fill="none"
        stroke="#272730"
        strokeWidth="1.5"
      />

      {/* Pegadores laterais da anilha olímpica */}
      <rect x="20.5" y="45" width="4.5" height="14" rx="2.25" fill="#0A0A0D" stroke="#32323D" strokeWidth="1" />
      <rect x="71" y="45" width="4.5" height="14" rx="2.25" fill="#0A0A0D" stroke="#32323D" strokeWidth="1" />

      {/* Traço orbital diagonal inspirado no bot do Grok */}
      <path
        d="M17 72C26 57 42 40 79 25"
        stroke={`url(#agon-orbit-grad-${mood})`}
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.72"
      />

      {/* Visor facial central estilo companion bot */}
      <rect
        x="29"
        y="37"
        width="38"
        height="30"
        rx="13"
        fill="#0B0B0F"
        stroke={glowColor}
        strokeOpacity={isOnFire ? '0.65' : '0.45'}
        strokeWidth="1.4"
      />

      {/* Expressões faciais LED */}
      {isOnFire ? (
        <g>
          {/* Olhos felizes em arco luminoso */}
          <path
            d="M36 51C37.5 46.8 41.5 46.8 43 51"
            stroke={eyeColor}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M53 51C54.5 46.8 58.5 46.8 60 51"
            stroke={eyeColor}
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Bochechas LED suaves */}
          <circle cx="35.5" cy="55.5" r="2" fill="#FB923C" opacity="0.65" />
          <circle cx="60.5" cy="55.5" r="2" fill="#FB923C" opacity="0.65" />
          {/* Sorriso confiante */}
          <path
            d="M43.5 56C45.5 59.2 50.5 59.2 52.5 56"
            stroke={eyeColor}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g className="agon-mascot-eyes">
          {/* Sobrancelhas tristes / preocupadas */}
          <path
            d="M35.5 44.5L42.5 42.5"
            stroke={glowColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M60.5 44.5L53.5 42.5"
            stroke={glowColor}
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Olhos LED grandes e fofinhos */}
          <ellipse cx="40" cy="50.5" rx="3.4" ry="4.4" fill={eyeColor} />
          <ellipse cx="56" cy="50.5" rx="3.4" ry="4.4" fill={eyeColor} />
          <circle cx="41.2" cy="48.8" r="1.2" fill="#FFFFFF" />
          <circle cx="57.2" cy="48.8" r="1.2" fill="#FFFFFF" />

          {/* Boquinha triste ou preocupada */}
          {isUrgent ? (
            <path
              d="M44 59.5C45.5 57.2 47 57.2 48 58.6C49 57.2 50.5 57.2 52 59.5"
              stroke={eyeColor}
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M44 59.5C46 57.2 50 57.2 52 59.5"
              stroke={eyeColor}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          )}
        </g>
      )}

      {/* Gotinha de suor animada no estado triste/urgente */}
      {!isOnFire && (
        <path
          d="M72 34C72 34 75.5 39.2 75.5 41.6C75.5 43.6 73.9 45.2 72 45.2C70.1 45.2 68.5 43.6 68.5 41.6C68.5 39.2 72 34 72 34Z"
          fill="#38BDF8"
          className="agon-mascot-sweat"
        />
      )}
    </svg>
  );
};
