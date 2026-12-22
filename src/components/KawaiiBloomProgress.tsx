"use client";

import { useId, type CSSProperties } from "react";

export interface KawaiiMilestone {
  num: number;
  title: string;
  done: boolean;
  active: boolean;
  onJump: () => void;
}

interface KawaiiBloomProgressProps {
  milestones: KawaiiMilestone[];
  progressPct: number;
}

/** Rosa kawaii abierta (múltiples pétalos en espiral, libre sin círculo contenedor) */
function OpenRoseSvg({
  size = 38,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const outerGrad = `roseOuter-${uid}`;
  const midGrad = `roseMid-${uid}`;
  const innerGrad = `roseInner-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 52 52"
      fill="none"
      aria-hidden="true"
      className={`drop-shadow-[0_3px_6px_rgba(236,72,153,0.28)] ${className}`}
    >
      <defs>
        <radialGradient id={outerGrad} cx="50%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FBCFE8" />
          <stop offset="60%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#DB2777" />
        </radialGradient>
        <radialGradient id={midGrad} cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFF1F7" />
          <stop offset="55%" stopColor="#F9A8D4" />
          <stop offset="100%" stopColor="#EC4899" />
        </radialGradient>
        <radialGradient id={innerGrad} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#FFF5F9" />
          <stop offset="100%" stopColor="#F472B6" />
        </radialGradient>
      </defs>

      {/* Hojitas delicadas detrás de la rosa */}
      <path
        d="M12 37 C7 34, 6 28, 11 26 C15 27, 17 31, 17 36 Z"
        fill="#86EFAC"
        stroke="#34D399"
        strokeWidth="0.9"
      />
      <path
        d="M40 37 C45 34, 46 28, 41 26 C37 27, 35 31, 35 36 Z"
        fill="#86EFAC"
        stroke="#34D399"
        strokeWidth="0.9"
      />

      {/* Pétalos exteriores (5 lóbulos suaves de rosa) */}
      {[0, 72, 144, 216, 288].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 26 26)`}>
          <path
            d="M26 26 C18 22, 14 13, 21 8.5 C24.5 6.3, 27.5 6.3, 31 8.5 C38 13, 34 22, 26 26 Z"
            fill={`url(#${outerGrad})`}
            stroke="#DB2777"
            strokeWidth="0.7"
          />
        </g>
      ))}

      {/* Pétalos intermedios rotados para efecto rosa llena */}
      {[36, 108, 180, 252, 324].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 26 26)`}>
          <path
            d="M26 26 C20.5 22.5, 18.5 16, 23 13 C25 11.7, 27 11.7, 29 13 C33.5 16, 31.5 22.5, 26 26 Z"
            fill={`url(#${midGrad})`}
            stroke="#EC4899"
            strokeWidth="0.65"
          />
        </g>
      ))}

      {/* Centro en espiral de la rosa */}
      <circle cx="26" cy="25.5" r="7.2" fill={`url(#${innerGrad})`} stroke="#EC4899" strokeWidth="0.7" />
      <path
        d="M26 22.2 C28.6 22.2, 29.8 24.4, 28.4 26.6 C27.1 28.6, 24.2 28.7, 22.9 26.8 C21.8 25.1, 22.8 23.1, 24.8 23.3 C26.2 23.4, 26.8 24.7, 25.9 25.6"
        stroke="#BE185D"
        strokeWidth="1.25"
        strokeLinecap="round"
        fill="none"
        opacity="0.78"
      />
      <circle cx="24.2" cy="23.4" r="1.1" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}

/** Capullo de rosa cerrado sobre la barra (sin círculo alrededor) */
function ClosedRosebudSvg({ active }: { active: boolean }) {
  const uid = useId().replace(/:/g, "");
  const budGrad = `rosebud-${uid}`;

  return (
    <svg
      width={active ? 30 : 25}
      height={active ? 30 : 25}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={active ? "drop-shadow-[0_2px_6px_rgba(236,72,153,0.35)]" : "drop-shadow-[0_1px_2px_rgba(236,72,153,0.16)]"}
    >
      <defs>
        <linearGradient id={budGrad} x1="20" y1="7" x2="20" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={active ? "#FBCFE8" : "#FCE7F3"} />
          <stop offset="55%" stopColor={active ? "#F472B6" : "#F9A8D4"} />
          <stop offset="100%" stopColor={active ? "#DB2777" : "#F472B6"} />
        </linearGradient>
      </defs>

      {/* Sépalos verdes que abrazan el capullo cerrado */}
      <path
        d="M20 31 C13.5 30.5, 10.5 26, 11.8 22.2 C15 23.6, 18 26.2, 20 29.8 Z"
        fill={active ? "#6EE7B7" : "#A7F3D0"}
        stroke={active ? "#10B981" : "#6EE7B7"}
        strokeWidth="0.9"
      />
      <path
        d="M20 31 C26.5 30.5, 29.5 26, 28.2 22.2 C25 23.6, 22 26.2, 20 29.8 Z"
        fill={active ? "#6EE7B7" : "#A7F3D0"}
        stroke={active ? "#10B981" : "#6EE7B7"}
        strokeWidth="0.9"
      />

      {/* Capullo cerrado en forma de lágrima rosada */}
      <path
        d="M20 29.5 C13.5 26.5, 12.8 16.5, 20 9 C27.2 16.5, 26.5 26.5, 20 29.5 Z"
        fill={`url(#${budGrad})`}
        stroke={active ? "#DB2777" : "#F472B6"}
        strokeWidth="1"
      />

      {/* Doblez interior del pétalo cerrado */}
      <path
        d="M17.2 26.5 C16.2 21, 18.2 14.5, 21.6 12.5"
        stroke="#FFF1F7"
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M22.5 25.5 C23.2 21.5, 22 17, 19.6 15"
        stroke={active ? "#BE185D" : "#EC4899"}
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.45"
      />
    </svg>
  );
}

const FINALE_POM_BUBBLES: { bx: string; by: string; color: string; size: number; delay: string }[] = [
  { bx: "-24px", by: "-20px", color: "#F472B6", size: 7, delay: "0ms" },
  { bx: "24px", by: "-18px", color: "#F9A8D4", size: 6, delay: "50ms" },
  { bx: "0px", by: "-28px", color: "#FDE68A", size: 6, delay: "25ms" },
  { bx: "-26px", by: "10px", color: "#FBCFE8", size: 5, delay: "80ms" },
  { bx: "26px", by: "12px", color: "#EC4899", size: 5, delay: "95ms" },
];

const FULL_BAR_BLOOMS = [
  { left: "16%", delay: "0ms", type: "rose" as const },
  { left: "28%", delay: "120ms", type: "bubble" as const },
  { left: "40%", delay: "80ms", type: "rose" as const },
  { left: "50%", delay: "160ms", type: "bubble" as const },
  { left: "60%", delay: "110ms", type: "rose" as const },
  { left: "72%", delay: "190ms", type: "bubble" as const },
  { left: "84%", delay: "140ms", type: "rose" as const },
];

export function KawaiiBloomProgress({
  milestones,
  progressPct,
}: KawaiiBloomProgressProps) {
  const completedCount = milestones.filter((m) => m.done).length;
  const allBloomed = completedCount === milestones.length && milestones.length > 0;

  // Avance lineal exacto entre los 4 puntos sobre la barra
  const lineFillPct =
    allBloomed
      ? 100
      : completedCount === 0
      ? 3
      : completedCount === 1
      ? 33.33
      : completedCount === 2
      ? 66.66
      : 92;

  return (
    <div className="w-full py-2.5 sm:py-3">
      {/* Pista lineal libre (sin tarjetita) con rosas encima de la barra */}
      <div className="relative pt-2 pb-0.5">
        {/* Línea rosada que atraviesa justo debajo de las flores */}
        <div
          className="absolute top-[25px] sm:top-[27px] h-2 rounded-full bg-pink-100/95 overflow-visible"
          style={{ left: "12.5%", right: "12.5%" }}
        >
          {/* Barra rosada que avanza con fluidez */}
          <div
            className={`relative h-full rounded-full transition-all duration-700 ease-out ${
              allBloomed
                ? "kawaii-pink-bar shadow-[0_0_18px_rgba(236,72,153,0.6)]"
                : "bg-gradient-to-r from-[#F9A8D4] via-[#F472B6] to-[#EC4899] shadow-[0_0_8px_rgba(244,114,182,0.3)]"
            }`}
            style={{ width: `${lineFillPct}%` }}
          >
            {/* Perlita sutil en la punta mientras avanza */}
            {!allBloomed && (
              <span className="absolute -right-1 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-lumica-500 shadow-xs" />
            )}
          </div>

          {/* RECIÉN AL TERMINAR (100%): ¡Florece toda la barra con mini rosas y burbujitas pom! */}
          {allBloomed && (
            <div className="pointer-events-none absolute inset-0 overflow-visible">
              {FULL_BAR_BLOOMS.map((sp, idx) =>
                sp.type === "rose" ? (
                  <span
                    key={idx}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 animate-kawaii-mini-bloom"
                    style={{ left: sp.left, animationDelay: sp.delay }}
                  >
                    <OpenRoseSvg size={20} />
                  </span>
                ) : (
                  <span
                    key={idx}
                    className="absolute -top-2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-gradient-to-br from-white via-pink-200 to-lumica-400 border border-white shadow-xs animate-kawaii-bubble-rise"
                    style={{ left: sp.left, animationDelay: sp.delay }}
                  />
                )
              )}
            </div>
          )}
        </div>

        {/* 4 Puntos florales libres (SIN círculo contenedor) encima de la barra */}
        <div className="relative z-10 grid grid-cols-4 gap-1">
          {milestones.map((m) => {
            const canClick = m.done || m.active;
            return (
              <div key={m.num} className="flex flex-col items-center text-center">
                <button
                  type="button"
                  onClick={() => canClick && m.onJump()}
                  aria-label={m.title}
                  className={`relative h-10 sm:h-11 w-10 sm:w-11 flex items-center justify-center bg-transparent transition-transform ${
                    canClick ? "cursor-pointer hover:scale-110" : "cursor-default"
                  }`}
                >
                  {/* Al terminar todo (100%): efecto "¡pom!" de anillo + burbujitas en cada rosa */}
                  {allBloomed && (
                    <>
                      <span
                        key={`ring-${m.num}`}
                        className="pointer-events-none absolute inset-0 rounded-full border-2 border-lumica-400 animate-kawaii-pom-ring"
                      />
                      {FINALE_POM_BUBBLES.map((b, i) => (
                        <span
                          key={`b-${m.num}-${i}`}
                          className="pointer-events-none absolute rounded-full animate-kawaii-pom-bubble"
                          style={
                            {
                              width: b.size,
                              height: b.size,
                              backgroundColor: b.color,
                              animationDelay: b.delay,
                              "--bx": b.bx,
                              "--by": b.by,
                            } as CSSProperties
                          }
                        />
                      ))}
                    </>
                  )}

                  {/* Capullo cerrado → se abre en rosa al completar el paso */}
                  {m.done ? (
                    <span className={allBloomed ? "animate-kawaii-sway" : "animate-kawaii-bloom"}>
                      <OpenRoseSvg size={38} />
                    </span>
                  ) : (
                    <span className={m.active ? "animate-kawaii-bud" : ""}>
                      <ClosedRosebudSvg active={m.active} />
                    </span>
                  )}
                </button>

                {/* Solo el nombre limpio del paso */}
                <span
                  className={`mt-1 text-[11px] sm:text-xs font-bold leading-tight transition-colors ${
                    m.done
                      ? "text-lumica-600"
                      : m.active
                      ? "text-ink"
                      : "text-ink-subtle"
                  }`}
                >
                  {m.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Estado final súper limpio cuando florece todo ("Lista") */}
      {allBloomed && (
        <div className="mt-2 flex justify-center">
          <span className="animate-kawaii-mini-bloom inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#F472B6] to-[#EC4899] text-white text-[11px] font-bold px-3.5 py-0.5 shadow-pink">
            Lista · {progressPct}%
          </span>
        </div>
      )}
    </div>
  );
}
