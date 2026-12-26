import React from 'react';

export type StreakMascotMood = 'on_fire' | 'happy' | 'sad' | 'urgent';

interface AgonStreakMascotProps {
  mood: StreakMascotMood;
  size?: number;
  className?: string;
}

/**
 * Minimalist flat-vector Agon Mascot faithful to the official design:
 * pure white circle, curved charcoal headband with volt-lime emblem, and clean blinking eyes.
 */
export const AgonStreakMascot: React.FC<AgonStreakMascotProps> = ({
  mood,
  size = 64,
  className = ''
}) => {
  const isOnFire = mood === 'on_fire';
  const isHappy = mood === 'happy';
  const isSadOrUrgent = mood === 'sad' || mood === 'urgent';

  const cy = isOnFire ? 56 : 50;
  const r = isOnFire ? 33 : 40;
  const scale = r / 40;

  const motionClass =
    isOnFire || isHappy
      ? 'agon-mascot-float'
      : mood === 'urgent'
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
      {/* Chama limpa e forte (flat vector, sem firulas) no estado on_fire */}
      {isOnFire && (
        <g className="agon-mascot-flame">
          <path
            d="M48 2C56 14 67 18 70 30C76 24 82 30 80 42C87 51 85 69 74 79C61 91 35 91 22 79C11 69 9 51 16 42C14 30 20 24 26 30C29 18 40 14 48 2Z"
            fill="#F97316"
          />
          <path
            d="M48 11C54 20 62 24 64 35C69 32 73 37 71 47C76 54 74 66 65 74C55 82 41 82 31 74C22 66 20 54 25 47C23 37 27 32 32 35C34 24 42 20 48 11Z"
            fill="#FACC15"
          />
        </g>
      )}

      {/* Mascote oficial simples e fiel ao print */}
      <g transform={`translate(48 ${cy}) scale(${scale}) translate(-48 -50)`}>
        <circle
          cx="48"
          cy="50"
          r="40"
          fill="#FFFFFF"
          stroke="rgba(15, 23, 42, 0.1)"
          strokeWidth="1.2"
        />

        {/* Faixa esportiva escura */}
        <path
          d="M11.5 29.5C25 22.8 71 22.8 84.5 29.5L88.8 39.2C89.4 40.6 88.2 42 86.7 41.5C71.5 36.2 24.5 36.2 9.3 41.5C7.8 42 6.6 40.6 7.2 39.2L11.5 29.5Z"
          fill="#17191F"
        />

        {/* Emblema verde-limão central */}
        <g transform="translate(48 31.2)">
          <path d="M1.2 -5.2H5.1L-1.2 5.2H-5.1L1.2 -5.2Z" fill="#C4F116" />
          <path d="M-4.8 -4.4H-1.9L-4.3 -0.4H-7.2L-4.8 -4.4Z" fill="#C4F116" />
          <path d="M4.3 0.4H7.2L4.8 4.4H1.9L4.3 0.4Z" fill="#C4F116" />
        </g>

        {/* Olhos limpos em flat dark, apenas piscando */}
        <g className="agon-mascot-blink">
          {isHappy ? (
            <>
              <path
                d="M31 56C33.2 49.5 39.8 49.5 42 56"
                stroke="#17191F"
                strokeWidth="5.2"
                strokeLinecap="round"
              />
              <path
                d="M54 56C56.2 49.5 62.8 49.5 65 56"
                stroke="#17191F"
                strokeWidth="5.2"
                strokeLinecap="round"
              />
            </>
          ) : isSadOrUrgent ? (
            <>
              <path
                d="M31.5 52.8C31.5 50.4 38.5 46.8 41.2 48.2C42.6 48.9 43 50.4 43 52.4V59.6C43 62.8 40.4 65.4 37.25 65.4C34.1 65.4 31.5 62.8 31.5 59.6V52.8Z"
                fill="#17191F"
              />
              <path
                d="M64.5 52.8C64.5 50.4 57.5 46.8 54.8 48.2C53.4 48.9 53 50.4 53 52.4V59.6C53 62.8 55.6 65.4 58.75 65.4C61.9 65.4 64.5 62.8 64.5 59.6V52.8Z"
                fill="#17191F"
              />
            </>
          ) : (
            <>
              <path
                d="M31.5 49.6C31.5 47.4 33.4 46.2 35.4 47.1L40.8 49.6C42.1 50.2 43 51.5 43 53V59.6C43 62.8 40.4 65.4 37.25 65.4C34.1 65.4 31.5 62.8 31.5 59.6V49.6Z"
                fill="#17191F"
              />
              <path
                d="M64.5 49.6C64.5 47.4 62.6 46.2 60.6 47.1L55.2 49.6C53.9 50.2 53 51.5 53 53V59.6C53 62.8 55.6 65.4 58.75 65.4C61.9 65.4 64.5 62.8 64.5 59.6V49.6Z"
                fill="#17191F"
              />
            </>
          )}
        </g>
      </g>
    </svg>
  );
};
