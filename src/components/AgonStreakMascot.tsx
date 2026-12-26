import React, { useEffect, useId, useRef, useState } from 'react';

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
 * Official minimalist 3D-shaded Agon Mascot with Cobalt Blue headband emblem,
 * dynamic ribbon knot silhouette, synced floating shadow, idle float, natural
 * blinking, streak states (on_fire, at_risk, zero), reward celebration
 * (squash & stretch + cobalt particles), focus breathing, and click Easter egg.
 */
export const AgonStreakMascot: React.FC<AgonStreakMascotProps> = ({
  mood,
  size = 64,
  className = '',
  interactive = true
}) => {
  const uid = useId().replace(/:/g, '');
  const sphereGradId = `agon-sphere-${uid}`;
  const bandGradId = `agon-band-${uid}`;
  const shadowBlurId = `agon-shadow-blur-${uid}`;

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

  const shadowMotionClass =
    easterEgg === 'spin'
      ? 'agon-shadow-spin'
      : isCelebrate
        ? 'agon-shadow-celebrate'
        : isFocus
          ? 'agon-shadow-focus-breathe'
          : isZero
            ? 'agon-shadow-zero'
            : isOnFire
              ? 'agon-shadow-idle-lively'
              : 'agon-shadow-idle-float';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 106"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      onClick={interactive ? triggerEasterEgg : undefined}
      style={{ cursor: interactive ? 'pointer' : undefined, overflow: 'visible' }}
      data-mascot-mood={normalizedMood}
      data-easter-egg={easterEgg}
      aria-hidden="true"
    >
      <defs>
        {/* Volume 3D: branco puro no topo esquerdo descendo para cinza/azul suave na base */}
        <radialGradient id={sphereGradId} cx="34%" cy="26%" r="72%" fx="30%" fy="22%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="56%" stopColor="#F8FAFC" />
          <stop offset="86%" stopColor="#E4E4E7" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </radialGradient>

        {/* Gradiente sutil na faixa para acompanhar o volume esférico */}
        <linearGradient id={bandGradId} x1="48" y1="24" x2="48" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#262932" />
          <stop offset="100%" stopColor="#14161B" />
        </linearGradient>

        {/* Blur suave para a sombra flutuante no chão */}
        <filter id={shadowBlurId} x="-40%" y="-100%" width="180%" height="300%">
          <feGaussianBlur stdDeviation="2.8" />
        </filter>
      </defs>

      {/* Sombra flutuante sincronizada com o sobe-e-desce do mascote */}
      <ellipse
        cx="48"
        cy="96"
        rx="25"
        ry="4.8"
        fill="#71717A"
        filter={`url(#${shadowBlurId})`}
        className={`agon-mascot-shadow ${shadowMotionClass}`}
      />

      {/* Grupo animado do corpo do mascote */}
      <g className={bodyMotionClass}>
        {/* Partículas em Azul Cobalto saindo da faixa (estado celebrate: treino concluído / novo PR) */}
        {isCelebrate && (
          <g className="agon-mascot-particles">
            <circle cx="24" cy="12" r="3" fill="#3B6BFF" />
            <circle cx="48" cy="4" r="3.4" fill="#608BFF" />
            <circle cx="72" cy="12" r="3" fill="#2962FF" />
            <rect x="13" y="23" width="4.5" height="4.5" rx="1" transform="rotate(25 13 23)" fill="#608BFF" />
            <rect x="78" y="22" width="4.5" height="4.5" rx="1" transform="rotate(-20 78 22)" fill="#3B6BFF" />
            <circle cx="36" cy="7" r="2.2" fill="#93C5FD" />
            <circle cx="60" cy="7" r="2.2" fill="#93C5FD" />
          </g>
        )}

        {/* Esfera 3D com radialGradient */}
        <circle
          cx="48"
          cy="48"
          r="36"
          fill={`url(#${sphereGradId})`}
          stroke="rgba(15, 23, 42, 0.1)"
          strokeWidth="1.1"
        />

        {/* Detalhe de nó e pontas da faixa à direita para quebrar a silhueta circular */}
        <g className="agon-mascot-headband-knot">
          <path
            d="M86.2 34.4C90.2 32.2 93.8 32.6 95.8 34.5C93.5 36.2 90.4 36.7 86.4 36.7Z"
            fill="#17191F"
          />
          <path
            d="M85.6 37.1C89.8 38.2 93 40.5 94.3 43.4C91.2 42.9 88.2 41.3 84.8 38.8Z"
            fill="#14161B"
          />
          <ellipse
            cx="85.2"
            cy="35.8"
            rx="3.2"
            ry="4"
            transform="rotate(-12 85.2 35.8)"
            fill="#1E2028"
          />
        </g>

        {/* Faixa esportiva curvada passando ~2px fora das laterais com pontas arredondadas */}
        <path
          d="M12.6 29.8C25.2 23.4 70.8 23.4 83.4 29.8L86.4 35.9C87.4 37.9 85.8 40.1 83.6 39.5C69.4 34.9 26.6 34.9 12.4 39.5C10.2 40.1 8.6 37.9 9.6 35.9L12.6 29.8Z"
          fill={`url(#${bandGradId})`}
        />

        {/* Emblema NoxarFit (3 barras inclinadas ascendentes) na faixa */}
        <g transform="translate(48 31.2)" className={emblemAnimClass}>
          <rect
            x="-6.6"
            y="-0.6"
            width="3.2"
            height="5.6"
            rx="1.6"
            transform="skewX(-16)"
            fill={emblemColor}
          />
          <rect
            x="-1.6"
            y="-2.8"
            width="3.2"
            height="7.8"
            rx="1.6"
            transform="skewX(-16)"
            fill={isZero ? '#71717A' : '#FFFFFF'}
          />
          <rect
            x="3.4"
            y="-5.0"
            width="3.2"
            height="10.0"
            rx="1.6"
            transform="skewX(-16)"
            fill={emblemColor}
          />
        </g>

        {/* Olhos expressivos com piscada natural + Easter egg de piscadela */}
        <g className={isZero || easterEgg === 'wink' ? '' : 'agon-mascot-blink'}>
          {easterEgg === 'wink' ? (
            <>
              {/* Olho esquerdo aberto + olho direito piscando (;) */}
              <rect x="32.5" y="47" width="10" height="15.2" rx="5" fill="#17191F" />
              <path
                d="M53.5 54.6C56 50.8 61.5 50.8 64 54.6"
                stroke="#17191F"
                strokeWidth="4.4"
                strokeLinecap="round"
              />
            </>
          ) : isZero ? (
            <>
              {/* Streak zerado: tracinhos retos (- -) */}
              <line x1="31.5" y1="55.5" x2="43" y2="55.5" stroke="#17191F" strokeWidth="4.2" strokeLinecap="round" />
              <line x1="53" y1="55.5" x2="64.5" y2="55.5" stroke="#17191F" strokeWidth="4.2" strokeLinecap="round" />
            </>
          ) : isOnFire || isCelebrate ? (
            <>
              {/* Em dia / Celebração: olhos em arco feliz (^ ^) */}
              <path
                d="M31.2 56C33.6 49.4 40 49.4 42.4 56"
                stroke="#17191F"
                strokeWidth="4.8"
                strokeLinecap="round"
              />
              <path
                d="M53.6 56C56 49.4 62.4 49.4 64.8 56"
                stroke="#17191F"
                strokeWidth="4.8"
                strokeLinecap="round"
              />
            </>
          ) : isAtRisk ? (
            <g className="agon-mascot-glance">
              {/* Em risco: olhos meio cerrados olhando para os lados */}
              <rect x="32" y="51.8" width="11" height="9" rx="4.5" fill="#17191F" />
              <rect x="53" y="51.8" width="11" height="9" rx="4.5" fill="#17191F" />
            </g>
          ) : (
            <>
              {/* Modo Foco (durante o treino): olhar determinado inclinado para dentro */}
              <path
                d="M32 48.2C32 46.1 33.8 45 35.7 45.8L40.8 48.2C42.1 48.8 42.9 50 42.9 51.4V57.7C42.9 60.8 40.4 63.2 37.45 63.2C34.5 63.2 32 60.8 32 57.7V48.2Z"
                fill="#17191F"
              />
              <path
                d="M64 48.2C64 46.1 62.2 45 60.3 45.8L55.2 48.2C53.9 48.8 53.1 50 53.1 51.4V57.7C53.1 60.8 55.6 63.2 58.55 63.2C61.5 63.2 64 60.8 64 57.7V48.2Z"
                fill="#17191F"
              />
            </>
          )}
        </g>

        {/* Gotinha de suor discreta no canto (somente em risco) */}
        {isAtRisk && (
          <path
            d="M78 44.5C78 44.5 81 49 81 51.1C81 52.8 79.7 54.1 78 54.1C76.3 54.1 75 52.8 75 51.1C75 49 78 44.5 78 44.5Z"
            fill="#38BDF8"
            className="agon-mascot-sweat"
          />
        )}
      </g>
    </svg>
  );
};
