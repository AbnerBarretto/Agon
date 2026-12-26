import React, { useEffect, useRef, useState } from 'react';

export type StreakMascotMood =
  | 'on_fire'
  | 'happy'
  | 'at_risk'
  | 'sad'
  | 'urgent'
  | 'zero'
  | 'celebrate'
  | 'focus';

interface AgonStreakMascotProps {
  mood: StreakMascotMood;
  size?: number;
  className?: string;
  interactive?: boolean;
}

type EasterEggAction = 'none' | 'wink' | 'spin';

/**
 * Official minimalist Agon Mascot with Cobalt Blue headband emblem, idle float,
 * natural blinking, streak states (on_fire, at_risk, zero), reward celebration
 * (squash & stretch + cobalt particles), focus breathing, and click Easter egg (wink / quick spin).
 */
export const AgonStreakMascot: React.FC<AgonStreakMascotProps> = ({
  mood,
  size = 64,
  className = '',
  interactive = true
}) => {
  const [easterEgg, setEasterEgg] = useState<EasterEggAction>('none');
  const nextEggRef = useRef<'wink' | 'spin'>('wink');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const triggerEasterEgg = () => {
    if (!interactive) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    const action = nextEggRef.current;
    nextEggRef.current = action === 'wink' ? 'spin' : 'wink';
    setEasterEgg(action);
    timerRef.current = setTimeout(() => {
      setEasterEgg('none');
    }, action === 'spin' ? 560 : 680);
  };

  const normalizedMood =
    mood === 'happy'
      ? 'on_fire'
      : mood === 'sad' || mood === 'urgent'
        ? 'at_risk'
        : mood;

  const isOnFire = normalizedMood === 'on_fire';
  const isAtRisk = normalizedMood === 'at_risk';
  const isZero = normalizedMood === 'zero';
  const isCelebrate = normalizedMood === 'celebrate';
  const isFocus = normalizedMood === 'focus';

  const emblemColor = isZero
    ? '#52525B'
    : isAtRisk
      ? '#F59E0B'
      : '#3B6BFF';

  const emblemAnimClass = isZero
    ? ''
    : isAtRisk
      ? 'agon-emblem-amber-blink'
      : 'agon-emblem-pulse';

  const bodyMotionClass =
    easterEgg === 'spin'
      ? 'agon-mascot-spin'
      : isCelebrate
        ? 'agon-mascot-celebrate'
        : isFocus
          ? 'agon-mascot-focus-breathe'
          : isZero
            ? 'agon-mascot-zero'
            : isOnFire
              ? 'agon-mascot-idle-lively'
              : 'agon-mascot-idle-float';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${bodyMotionClass} ${className}`.trim()}
      onClick={interactive ? triggerEasterEgg : undefined}
      style={{ cursor: interactive ? 'pointer' : undefined, overflow: 'visible' }}
      data-mascot-mood={normalizedMood}
      data-easter-egg={easterEgg}
      aria-hidden="true"
    >
      {/* Partículas em Azul Cobalto saindo da faixa (estado celebrate: treino concluído / novo PR) */}
      {isCelebrate && (
        <g className="agon-mascot-particles">
          <circle cx="24" cy="14" r="3" fill="#3B6BFF" />
          <circle cx="48" cy="6" r="3.4" fill="#608BFF" />
          <circle cx="72" cy="14" r="3" fill="#2962FF" />
          <rect x="14" y="25" width="4.5" height="4.5" rx="1" transform="rotate(25 14 25)" fill="#608BFF" />
          <rect x="77" y="24" width="4.5" height="4.5" rx="1" transform="rotate(-20 77 24)" fill="#3B6BFF" />
          <circle cx="36" cy="9" r="2.2" fill="#93C5FD" />
          <circle cx="60" cy="9" r="2.2" fill="#93C5FD" />
        </g>
      )}

      {/* Corpo esférico branco minimalista */}
      <circle
        cx="48"
        cy="50"
        r="39"
        fill="#FFFFFF"
        stroke="rgba(15, 23, 42, 0.12)"
        strokeWidth="1.2"
      />

      {/* Faixa esportiva escura curvada */}
      <path
        d="M12.5 30C25.5 23.4 70.5 23.4 83.5 30L87.8 39.4C88.4 40.8 87.2 42.1 85.7 41.6C70.8 36.4 25.2 36.4 10.3 41.6C8.8 42.1 7.6 40.8 8.2 39.4L12.5 30Z"
        fill="#17191F"
      />

      {/* Emblema Agon na faixa (Azul Cobalto pulsando | Âmbar piscando | Cinza apagado) */}
      <g transform="translate(48 31.6)" className={emblemAnimClass}>
        <path d="M1.2 -5.1H5L-1.2 5.1H-5L1.2 -5.1Z" fill={emblemColor} />
        <path d="M-4.7 -4.3H-1.9L-4.2 -0.4H-7L-4.7 -4.3Z" fill={emblemColor} />
        <path d="M4.2 0.4H7L4.7 4.3H1.9L4.2 0.4Z" fill={emblemColor} />
      </g>

      {/* Olhos expressivos com piscada natural + Easter egg de piscadela */}
      <g className={isZero || easterEgg === 'wink' ? '' : 'agon-mascot-blink'}>
        {easterEgg === 'wink' ? (
          <>
            {/* Olho esquerdo aberto + olho direito piscando (;) */}
            <rect x="32" y="48.5" width="10.5" height="16" rx="5.25" fill="#17191F" />
            <path
              d="M54 56.5C56.5 52.5 62.5 52.5 65 56.5"
              stroke="#17191F"
              strokeWidth="4.6"
              strokeLinecap="round"
            />
          </>
        ) : isZero ? (
          <>
            {/* Streak zerado: tracinhos retos (- -) */}
            <line x1="31" y1="57" x2="43" y2="57" stroke="#17191F" strokeWidth="4.4" strokeLinecap="round" />
            <line x1="53" y1="57" x2="65" y2="57" stroke="#17191F" strokeWidth="4.4" strokeLinecap="round" />
          </>
        ) : isOnFire || isCelebrate ? (
          <>
            {/* Em dia / Celebração: olhos em arco feliz (^ ^) */}
            <path
              d="M30.5 57.5C33 50.5 40 50.5 42.5 57.5"
              stroke="#17191F"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M53.5 57.5C56 50.5 63 50.5 65.5 57.5"
              stroke="#17191F"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </>
        ) : isAtRisk ? (
          <g className="agon-mascot-glance">
            {/* Em risco: olhos meio cerrados olhando para os lados */}
            <rect x="31.5" y="53.5" width="11.5" height="9.5" rx="4.75" fill="#17191F" />
            <rect x="53" y="53.5" width="11.5" height="9.5" rx="4.75" fill="#17191F" />
          </g>
        ) : (
          <>
            {/* Modo Foco (durante o treino): olhar determinado inclinado para dentro */}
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

      {/* Gotinha de suor discreta no canto (somente em risco) */}
      {isAtRisk && (
        <path
          d="M80 43C80 43 83.2 47.8 83.2 50C83.2 51.8 81.8 53.2 80 53.2C78.2 53.2 76.8 51.8 76.8 50C76.8 47.8 80 43 80 43Z"
          fill="#38BDF8"
          className="agon-mascot-sweat"
        />
      )}
    </svg>
  );
};
