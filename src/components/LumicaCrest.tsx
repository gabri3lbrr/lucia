import React from "react";

interface LumicaWordmarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Logotipo tipográfico oficial LUMICA Beauty (sin círculo):
 * - "LUMICA" en doble línea geométrica rosada (fiel al logo de la marca)
 * - "Beauty" en tipografía bold geométrica rosada
 */
export function LumicaWordmark({ size = "md", className = "" }: LumicaWordmarkProps) {
  const dims =
    size === "sm"
      ? "h-8 w-auto"
      : size === "lg"
      ? "h-12 w-auto"
      : "h-9 sm:h-10 w-auto";

  return (
    <svg
      viewBox="0 0 212 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dims} shrink-0 select-none ${className}`}
      role="img"
      aria-label="Lumica Beauty"
    >
      {/* ======= LUMICA (doble línea geométrica redondeada) ======= */}
      <g
        stroke="#FF639A"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        {/* L */}
        <path d="M10 10 V48 H31" />
        <path d="M17 10 V41 H31" />

        {/* U */}
        <path d="M41 10 V35 C41 44 47 49 55 49 C63 49 69 44 69 35 V10" />
        <path d="M48 10 V35 C48 40 51 42.5 55 42.5 C59 42.5 62 40 62 35 V10" />

        {/* M */}
        <path d="M80 48 V10 L96 34 L112 10 V48" />
        <path d="M87 48 V24 L96 38 L105 24 V48" />

        {/* I */}
        <path d="M123 10 V48" />
        <path d="M130 10 V48" />

        {/* C */}
        <path d="M167 16 C163 11.5 157 9.5 151 11 C143 13 139 20.5 139 29 C139 37.5 143 45 151 47 C157 48.5 163 46.5 167 42" />
        <path d="M162 20.5 C159.5 17.5 155.5 16.5 152 17.5 C147.5 19 145.5 23.5 145.5 29 C145.5 34.5 147.5 39 152 40.5 C155.5 41.5 159.5 40.5 162 37.5" />

        {/* A */}
        <path d="M175 48 L190 10 L205 48" />
        <path d="M182.5 48 L190 28 L197.5 48" />
        <path d="M185.5 39 H194.5" />
      </g>

      {/* ======= Beauty (sans geométrica bold rosada) ======= */}
      <text
        x="106"
        y="78"
        textAnchor="middle"
        fill="#FF639A"
        fontFamily="var(--font-jakarta), 'Plus Jakarta Sans', system-ui, sans-serif"
        fontWeight="800"
        fontSize="26"
        letterSpacing="0.5"
      >
        Beauty
      </text>
    </svg>
  );
}

/**
 * Alias de compatibilidad: renderiza las letras limpias de la marca sin círculo.
 */
export function LumicaCrest({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  return <LumicaWordmark size={size} />;
}
