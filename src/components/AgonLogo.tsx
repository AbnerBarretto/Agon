import React from 'react';

interface AgonLogoProps {
  size?: number;
  className?: string;
  withBackground?: boolean;
}

export const AgonLogo: React.FC<AgonLogoProps> = ({ size = 36, className = '', withBackground = true }) => {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 512 512" 
      fill="none" 
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {withBackground && (
        <>
          <rect width="512" height="512" rx="112" fill="#14161E" />
          <rect x="2" y="2" width="508" height="508" rx="110" stroke="#252936" strokeWidth="3" />
        </>
      )}

      <g id="agon-geometric-logo">
        {/* Perna Esquerda Facetada do 'A' */}
        <polygon points="175,390 225,390 236,305 175,390" fill="#B4F200" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="175,390 236,305 208,260 175,390" fill="#CAFF08" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="208,260 236,305 264,195 208,260" fill="#9CD800" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="208,260 264,195 242,175 208,260" fill="#DBFF33" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="242,175 264,195 268,172 242,175" fill="#B8F400" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="242,175 268,172 268,168 242,168 242,175" fill="#E4FF54" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />

        {/* Trave Superior e Conexão Central */}
        <polygon points="268,172 264,195 278,245 278,205" fill="#8AC200" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />

        {/* Perna Direita do 'A' */}
        <polygon points="278,295 320,390 348,390 278,295" fill="#AEEA00" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="278,295 320,390 300,390 278,295" fill="#88BE00" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="295,265 278,295 348,390 328,295" fill="#C4FF00" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />

        {/* Flecha Dinâmica Diagonal Ascendente */}
        <polygon points="218,390 252,320 286,220 236,305 218,390" fill="#C6FF00" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="218,390 286,220 306,192 252,320" fill="#E2FF4A" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="286,220 306,192 316,212 296,240" fill="#9EDA00" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />

        {/* Ponta da Flecha (Nordeste) */}
        <polygon points="284,204 330,172 322,130 284,204" fill="#CAFF05" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="322,130 330,172 342,176 322,130" fill="#F0FF70" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="322,130 342,176 332,230 322,130" fill="#B4F200" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="314,200 332,230 324,256 308,226" fill="#8AC200" stroke="#12151D" strokeWidth="3.5" strokeLinejoin="round" />
      </g>
    </svg>
  );
};
