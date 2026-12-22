"use client";

interface RealisticRibbonBowProps {
  className?: string;
}

/**
 * Moño satinado realista en SVG multicapa:
 * - Colas de listón con corte en V y caída curva natural
 * - Pliegues internos oscuros para dar profundidad 3D real
 * - Lazos frontales abombados con brillos satinados y dobleces hacia el nudo
 * - Nudo central acolchado con sombra de sujeción
 */
export function RealisticRibbonBow({ className = "w-36 h-24" }: RealisticRibbonBowProps) {
  return (
    <svg
      viewBox="0 0 220 155"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <filter id="bowShadow" x="-15%" y="-15%" width="130%" height="145%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#7A1244" floodOpacity="0.32" />
        </filter>

        {/* Gradiente principal satinado blanco-marfil rosado */}
        <linearGradient id="satinMainL" x1="15" y1="20" x2="108" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="42%" stopColor="#FFF1F7" />
          <stop offset="78%" stopColor="#FBCFE8" />
          <stop offset="100%" stopColor="#F472B6" />
        </linearGradient>

        <linearGradient id="satinMainR" x1="205" y1="20" x2="112" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="42%" stopColor="#FFF1F7" />
          <stop offset="78%" stopColor="#FBCFE8" />
          <stop offset="100%" stopColor="#F472B6" />
        </linearGradient>

        {/* Sombra interna profunda del lazo */}
        <linearGradient id="satinInner" x1="110" y1="30" x2="110" y2="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BE185D" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#DB2777" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#9D174D" stopOpacity="0.85" />
        </linearGradient>

        {/* Colas de listón */}
        <linearGradient id="tailLeft" x1="100" y1="75" x2="55" y2="148" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F9A8D4" />
          <stop offset="35%" stopColor="#FFF5FA" />
          <stop offset="85%" stopColor="#FCE7F3" />
          <stop offset="100%" stopColor="#F472B6" />
        </linearGradient>

        <linearGradient id="tailRight" x1="120" y1="75" x2="165" y2="148" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F9A8D4" />
          <stop offset="35%" stopColor="#FFF5FA" />
          <stop offset="85%" stopColor="#FCE7F3" />
          <stop offset="100%" stopColor="#F472B6" />
        </linearGradient>

        {/* Nudo central */}
        <radialGradient id="knotGrad" cx="42%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="52%" stopColor="#FCE7F3" />
          <stop offset="100%" stopColor="#EC4899" />
        </radialGradient>

        {/* Brillo especular superior */}
        <linearGradient id="silkHighlight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g filter="url(#bowShadow)">
        {/* Cola izquierda con caída orgánica y corte en V */}
        <path
          d="M104 72 C92 94, 78 118, 52 144 L69 134 L77 148 C92 126, 102 103, 111 82 Z"
          fill="url(#tailLeft)"
          stroke="#F9A8D4"
          strokeWidth="0.9"
        />
        {/* Sombra superior en la cola izquierda bajo el nudo */}
        <path
          d="M102 74 C96 86, 91 96, 86 104 L99 98 C104 90, 108 83, 110 79 Z"
          fill="#9D174D"
          fillOpacity="0.22"
        />

        {/* Cola derecha con caída orgánica y corte en V */}
        <path
          d="M116 72 C128 94, 142 118, 168 144 L151 134 L143 148 C128 126, 118 103, 109 82 Z"
          fill="url(#tailRight)"
          stroke="#F9A8D4"
          strokeWidth="0.9"
        />
        <path
          d="M118 74 C124 86, 129 96, 134 104 L121 98 C116 90, 112 83, 110 79 Z"
          fill="#9D174D"
          fillOpacity="0.22"
        />

        {/* Interior profundo del lazo izquierdo (cavidad 3D) */}
        <path
          d="M105 63 C82 40, 32 30, 22 57 C16 74, 34 95, 65 92 C84 90, 97 79, 106 72 Z"
          fill="url(#satinInner)"
        />

        {/* Interior profundo del lazo derecho (cavidad 3D) */}
        <path
          d="M115 63 C138 40, 188 30, 198 57 C204 74, 186 95, 155 92 C136 90, 123 79, 114 72 Z"
          fill="url(#satinInner)"
        />

        {/* Lazo frontal izquierdo abombado */}
        <path
          d="M104 60 C89 34, 48 12, 23 26 C6 36, 5 64, 24 78 C43 92, 81 80, 104 69 Z"
          fill="url(#satinMainL)"
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />
        {/* Brillo satinado en la curva del lazo izquierdo */}
        <path
          d="M92 54 C76 34, 44 21, 27 32 C17 39, 17 52, 26 60 C40 44, 70 43, 92 54 Z"
          fill="url(#silkHighlight)"
          opacity="0.72"
        />
        {/* Pliegues realistas convergiendo al nudo izquierdo */}
        <path
          d="M101 64 C83 56, 59 54, 40 62"
          stroke="#DB2777"
          strokeOpacity="0.28"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M101 68 C81 66, 60 69, 44 74"
          stroke="#BE185D"
          strokeOpacity="0.22"
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        {/* Lazo frontal derecho abombado */}
        <path
          d="M116 60 C131 34, 172 12, 197 26 C214 36, 215 64, 196 78 C177 92, 139 80, 116 69 Z"
          fill="url(#satinMainR)"
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />
        {/* Brillo satinado en la curva del lazo derecho */}
        <path
          d="M128 54 C144 34, 176 21, 193 32 C203 39, 203 52, 194 60 C180 44, 150 43, 128 54 Z"
          fill="url(#silkHighlight)"
          opacity="0.72"
        />
        {/* Pliegues realistas convergiendo al nudo derecho */}
        <path
          d="M119 64 C137 56, 161 54, 180 62"
          stroke="#DB2777"
          strokeOpacity="0.28"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M119 68 C139 66, 160 69, 176 74"
          stroke="#BE185D"
          strokeOpacity="0.22"
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        {/* Nudo central satinado y acolchado */}
        <path
          d="M99 54 C103 48, 117 48, 121 54 C124 60, 123 73, 119 79 C114 84, 106 84, 101 79 C97 73, 96 60, 99 54 Z"
          fill="url(#knotGrad)"
          stroke="#FFFFFF"
          strokeWidth="1.3"
        />
        {/* Reflejo superior del nudo */}
        <ellipse cx="108" cy="58" rx="6" ry="3.2" fill="#FFFFFF" opacity="0.75" />
      </g>
    </svg>
  );
}
