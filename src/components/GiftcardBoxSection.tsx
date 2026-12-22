"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Gift, Sparkles } from "lucide-react";
import { RealisticRibbonBow } from "./RealisticRibbonBow";

/**
 * Cuadrito minimalista centrado en la portada: "Giftcard para regalar".
 * Al presionar el botón, reproduce la secuencia de envoltorio paso a paso:
 *   1) Se envuelve suavemente en papel rosado Lumica
 *   2) Cruza el listón horizontal de izquierda a derecha
 *   3) Cruza el listón vertical de arriba a abajo (formando los 4 brazos del listón)
 *   4) Aparece el moño satinado realista en el centro con destellos
 *   5) Navega automáticamente a la página dedicada /giftcards
 */
export function GiftcardBoxSection() {
  const router = useRouter();
  const [stage, setStage] = useState<0 | 1 | 2 | 3 | 4>(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    router.prefetch("/giftcards");
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, [router]);

  function handleStartGiftSequence() {
    if (stage > 0) return;

    // 1. Se envuelve en rosado
    setStage(1);

    // 2. Listón horizontal (izquierda -> derecha)
    const t2 = window.setTimeout(() => setStage(2), 420);
    // 3. Listón vertical (arriba -> abajo)
    const t3 = window.setTimeout(() => setStage(3), 840);
    // 4. Moño realista al centro + destellos
    const t4 = window.setTimeout(() => setStage(4), 1240);
    // 5. Navegar a la página de Giftcard
    const t5 = window.setTimeout(() => {
      router.push("/giftcards");
    }, 1980);

    timersRef.current = [t2, t3, t4, t5];
  }

  return (
    <section id="giftcards" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="flex justify-center">
        <div
          onClick={handleStartGiftSequence}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleStartGiftSequence();
            }
          }}
          aria-label="Giftcard para regalar — tocar para envolver e ir a crear Giftcard"
          className={`group relative w-full max-w-[360px] sm:max-w-[390px] aspect-square rounded-[32px] bg-white border border-gray-200/90 shadow-card hover:shadow-2xl hover:shadow-lumica-500/15 transition-all duration-300 overflow-hidden cursor-pointer select-none flex flex-col items-center justify-center p-8 text-center ${
            stage === 0 ? "hover:-translate-y-1" : "border-lumica-300 scale-[1.01]"
          }`}
        >
          {/* ================= ESTADO NORMAL (ANTES DE TOCAR) ================= */}
          <div
            className={`relative z-10 flex flex-col items-center transition-all duration-400 ${
              stage >= 1 ? "opacity-0 scale-95 pointer-events-none" : "opacity-100 scale-100"
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-lumica-50 border border-lumica-200/80 text-lumica-500 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
              <Gift className="w-7 h-7" />
            </div>

            <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-lumica-500">
              LUMICA BEAUTY
            </p>

            <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-ink leading-tight">
              Giftcard para regalar
            </h2>

            <p className="mt-2.5 text-xs sm:text-sm text-ink-muted max-w-[250px] leading-relaxed">
              Sorprende con un servicio de belleza listo en PDF para correo o WhatsApp.
            </p>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleStartGiftSequence();
              }}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-lumica-500 hover:bg-lumica-600 text-white text-xs sm:text-sm font-bold px-6 py-3 shadow-pink transition-all active:scale-[0.98]"
            >
              <Gift className="w-4 h-4" />
              Tocar para regalar
            </button>
          </div>

          {/* ================= ETAPA 1: SE ENVUELVE EN ROSADO ================= */}
          <div
            className={`pointer-events-none absolute inset-0 bg-giftcard-gradient transition-all duration-500 ease-out origin-bottom ${
              stage >= 1 ? "opacity-100 scale-y-100" : "opacity-0 scale-y-0"
            }`}
          >
            {/* Brillo satinado diagonal sobre el papel de regalo */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/10" />
            <div className="absolute inset-4 rounded-[24px] border border-white/25" />
          </div>

          {/* ================= ETAPA 2: LISTÓN HORIZONTAL (IZQUIERDA → DERECHA) ================= */}
          <div
            className={`pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-11 sm:h-12 transition-transform duration-500 ease-out origin-left z-20 ${
              stage >= 2 ? "scale-x-100" : "scale-x-0"
            }`}
          >
            {/* Sombra del listón */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#FCE7F3] via-white to-[#F9A8D4] shadow-md" />
            {/* Costura / brillo satinado central */}
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-5 bg-white/80 border-y border-lumica-200/70" />
          </div>

          {/* ================= ETAPA 3: LISTÓN VERTICAL (ARRIBA → ABAJO) ================= */}
          <div
            className={`pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-11 sm:w-12 transition-transform duration-500 ease-out origin-top z-20 ${
              stage >= 3 ? "scale-y-100" : "scale-y-0"
            }`}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-[#FCE7F3] via-white to-[#F9A8D4] shadow-md" />
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-5 bg-white/80 border-x border-lumica-200/70" />
          </div>

          {/* ================= ETAPA 4: MOÑO SATINADO REALISTA + DESTELLOS ================= */}
          {stage >= 4 && (
            <>
              <div className="pointer-events-none absolute top-1/2 left-1/2 z-30 animate-bow-pop">
                <RealisticRibbonBow className="w-44 h-32 sm:w-48 sm:h-36" />
              </div>

              <Sparkles className="pointer-events-none absolute top-12 left-12 w-6 h-6 text-white z-30 animate-gift-sparkle" />
              <Sparkles className="pointer-events-none absolute top-10 right-14 w-5 h-5 text-amber-200 z-30 animate-gift-sparkle" />
              <Sparkles className="pointer-events-none absolute bottom-16 right-12 w-5 h-5 text-white z-30 animate-gift-sparkle" />

              <div className="pointer-events-none absolute bottom-5 inset-x-0 flex justify-center z-30">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 text-lumica-600 text-xs font-bold px-4 py-1.5 shadow-lg">
                  <Sparkles className="w-3.5 h-3.5" /> Preparando tu regalito...
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
