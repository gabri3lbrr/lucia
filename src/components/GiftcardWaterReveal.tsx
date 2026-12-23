"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileDown,
  Gift,
  Mail,
  MessageCircle,
  RotateCw,
  Sparkles,
} from "lucide-react";
import { BackButton } from "./BackButton";
import { GiftcardSolicitud, NEGOCIO_LUMICA } from "@/lib/data";
import { openPrintableGiftcardPdf } from "@/lib/giftcard-pdf";

/**
 * Superficie translúcida de agüita rosada (ondas líquidas suaves y reflejos de agua, sin puntos)
 */
export function WaterRippleOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Ondas suaves de agua en capas */}
      <svg
        viewBox="0 0 600 360"
        preserveAspectRatio="none"
        className="absolute -inset-x-6 -top-4 w-[114%] h-[112%] animate-water-wave opacity-40"
      >
        <defs>
          <linearGradient id="waterWaveA" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#FCE7F3" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <path
          d="M0,78 C95,38 175,112 285,72 C395,32 485,102 600,62 L600,0 L0,0 Z"
          fill="url(#waterWaveA)"
        />
        <path
          d="M0,196 C120,152 215,232 330,188 C445,144 515,216 600,178 L600,248 C485,286 390,214 280,256 C170,298 90,236 0,268 Z"
          fill="#FFFFFF"
          fillOpacity="0.14"
        />
      </svg>

      {/* Segunda capa de ondas líquidas en dirección opuesta */}
      <svg
        viewBox="0 0 600 360"
        preserveAspectRatio="none"
        className="absolute -inset-x-6 -bottom-4 w-[114%] h-[112%] animate-water-wave-rev opacity-35"
      >
        <path
          d="M0,292 C110,252 200,322 320,282 C435,244 510,308 600,268 L600,360 L0,360 Z"
          fill="#FFFFFF"
          fillOpacity="0.24"
        />
        <path
          d="M0,126 C140,162 245,94 375,134 C480,166 545,118 600,136"
          stroke="#FFFFFF"
          strokeOpacity="0.34"
          strokeWidth="2.4"
          fill="none"
        />
        <path
          d="M0,228 C125,258 260,196 395,236 C495,264 550,224 600,238"
          stroke="#FCE7F3"
          strokeOpacity="0.32"
          strokeWidth="2"
          fill="none"
        />
      </svg>

      {/* Reflejo de luz deslizándose sobre el agua */}
      <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-water-sheen" />
    </div>
  );
}

interface GiftcardWaterRevealProps {
  giftcard: GiftcardSolicitud;
  isClientSession: boolean;
  backHref: string;
  onResetNewGift: () => void;
}

const FRONT_TITLE = "Giftcard regalo";

export function GiftcardWaterReveal({
  giftcard,
  isClientSession,
  backHref,
  onResetNewGift,
}: GiftcardWaterRevealProps) {
  const [frontTitleText, setFrontTitleText] = useState("");
  const [showFrontBrand, setShowFrontBrand] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

  const [showBackBrand, setShowBackBrand] = useState(false);
  const [serviceText, setServiceText] = useState("");
  const [showParaLabel, setShowParaLabel] = useState(false);
  const [paraText, setParaText] = useState("");
  const [showDeLabel, setShowDeLabel] = useState(false);
  const [deText, setDeText] = useState("");
  const [msgText, setMsgText] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [animationDone, setAnimationDone] = useState(false);
  const [activeField, setActiveField] = useState<
    "front" | "service" | "para" | "de" | "msg" | "none"
  >("front");

  function skipToComplete() {
    setFrontTitleText(FRONT_TITLE);
    setShowFrontBrand(true);
    setIsFlipped(true);
    setShowBackBrand(true);
    setServiceText(giftcard.servicio_nombre);
    setShowParaLabel(true);
    setParaText(giftcard.para_nombre);
    setShowDeLabel(true);
    setDeText(giftcard.de_nombre);
    setMsgText(giftcard.mensaje ?? "");
    setShowCode(true);
    setActiveField("none");
    setAnimationDone(true);
  }

  useEffect(() => {
    let cancelled = false;
    const timers: Array<ReturnType<typeof setTimeout>> = [];

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = setTimeout(() => resolve(), ms);
        timers.push(id);
      });

    async function typeString(
      full: string,
      setter: (val: string) => void,
      msPerChar: number
    ) {
      for (let i = 1; i <= full.length; i++) {
        if (cancelled) return;
        setter(full.slice(0, i));
        await wait(msPerChar);
      }
    }

    async function runChoreography() {
      // 1. Parte de al frente: se escribe "Giftcard regalo" y aparece Lumica Beauty
      setActiveField("front");
      await wait(240);
      await typeString(FRONT_TITLE, setFrontTitleText, 55);
      if (cancelled) return;
      setShowFrontBrand(true);
      await wait(900);
      if (cancelled) return;

      // 2. La tarjeta se da vuelta suavemente en 3D
      setActiveField("none");
      setIsFlipped(true);
      await wait(850);
      if (cancelled) return;

      // 3. Reverso: marca rápida -> servicio (sin valor) -> Para -> De -> Mensaje -> Código
      setShowBackBrand(true);
      await wait(240);
      if (cancelled) return;

      setActiveField("service");
      await typeString(giftcard.servicio_nombre, setServiceText, 26);
      if (cancelled) return;
      await wait(160);

      setShowParaLabel(true);
      setActiveField("para");
      await typeString(giftcard.para_nombre, setParaText, 42);
      if (cancelled) return;
      await wait(150);

      setShowDeLabel(true);
      setActiveField("de");
      await typeString(giftcard.de_nombre, setDeText, 42);
      if (cancelled) return;

      if (giftcard.mensaje && giftcard.mensaje.trim().length > 0) {
        await wait(160);
        setActiveField("msg");
        await typeString(giftcard.mensaje.trim(), setMsgText, 28);
        if (cancelled) return;
      }

      await wait(220);
      setActiveField("none");
      setShowCode(true);

      await wait(350);
      if (cancelled) return;
      setAnimationDone(true);
    }

    runChoreography();

    return () => {
      cancelled = true;
      timers.forEach((id) => clearTimeout(id));
    };
  }, [giftcard]);

  const waShareText =
    `¡Hola ${giftcard.para_nombre}! Te tengo un regalito especial de ${NEGOCIO_LUMICA.nombre}:\n\n` +
    `Giftcard regalo: ${giftcard.servicio_nombre}\n` +
    `De parte de: ${giftcard.de_nombre}\n` +
    (giftcard.mensaje ? `Mensaje: "${giftcard.mensaje}"\n` : "") +
    `Código para canjear: ${giftcard.codigo}\n\n` +
    `Puedes canjear tu Giftcard y elegir tu día y hora disponible en Lumica Beauty Ovalle cuando quieras.`;

  return (
    <div className="min-h-screen bg-lumica-hero pb-20">
      <header className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-4 flex items-center justify-between gap-3">
        <BackButton
          href={backHref}
          label={isClientSession ? "Volver a Mi Cuenta" : "Volver al inicio"}
        />
        <span className="inline-flex items-center gap-1.5 font-semibold text-xs sm:text-sm text-lumica-600">
          <Gift className="w-4 h-4" /> Giftcard lista
        </span>
      </header>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-4 sm:pt-8">
        <div className="text-center mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold px-3.5 py-1">
            <CheckCircle2 className="w-4 h-4" />
            {giftcard.estado === "aprobada"
              ? "Pago aprobado y Giftcard emitida"
              : "Giftcard generada correctamente"}
          </span>
        </div>

        {/* Tarjeta 3D centrada con efecto agüita rosada */}
        <div className="gift-3d-scene w-full max-w-[460px] mx-auto">
          <div
            className={`gift-3d-card relative w-full min-h-[295px] sm:min-h-[315px] ${
              isFlipped ? "is-flipped" : ""
            }`}
          >
            {/* ==================== CARA FRONTAL ==================== */}
            <div className="gift-3d-face absolute inset-0 rounded-[28px] bg-giftcard-water text-white shadow-2xl shadow-lumica-500/35 border border-white/30 overflow-hidden flex flex-col items-center justify-center p-7 text-center">
              <WaterRippleOverlay />

              <div className="relative z-10 space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-xs border border-white/35 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-white">
                  <Sparkles className="w-3 h-3" /> Regalo especial
                </span>

                <p className="font-serif text-3xl sm:text-4xl font-bold tracking-tight min-h-[44px] drop-shadow-xs">
                  {frontTitleText}
                  {activeField === "front" && (
                    <span className="inline-block w-[2.5px] h-7 sm:h-8 bg-white ml-1 align-middle animate-caret" />
                  )}
                </p>

                <div
                  className={`transition-all duration-500 ${
                    showFrontBrand
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-2 pointer-events-none"
                  }`}
                >
                  <p className="text-xs uppercase tracking-[0.26em] text-white/85 font-semibold">
                    de
                  </p>
                  <p className="mt-1 font-serif text-2xl sm:text-3xl font-extrabold tracking-wide text-white drop-shadow-xs">
                    {NEGOCIO_LUMICA.nombre}
                  </p>
                </div>
              </div>
            </div>

            {/* ==================== CARA POSTERIOR (DETALLES ESCRITOS) ==================== */}
            <div className="gift-3d-face gift-3d-back relative w-full min-h-[295px] sm:min-h-[315px] rounded-[28px] bg-giftcard-water text-white shadow-2xl shadow-lumica-500/35 border border-white/30 overflow-hidden p-6 sm:p-7 flex flex-col justify-between text-left">
              <WaterRippleOverlay />

              {/* Marca arriba (aparece rápido) */}
              <div
                className={`relative z-10 flex items-center justify-between gap-2 transition-all duration-300 ${
                  showBackBrand ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"
                }`}
              >
                <span className="font-serif font-extrabold text-base sm:text-lg tracking-wide">
                  {NEGOCIO_LUMICA.nombre}
                </span>
                <span className="text-[10px] font-bold tracking-[0.24em] uppercase bg-white/20 backdrop-blur-xs border border-white/30 rounded-full px-3 py-0.5 text-white">
                  GIFTCARD
                </span>
              </div>

              {/* Servicio (SIN valor) + Para + De + Mensaje escribiéndose */}
              <div className="relative z-10 mt-4 space-y-3">
                <p className="font-serif text-xl sm:text-2xl font-extrabold leading-snug min-h-[32px] drop-shadow-xs">
                  {serviceText}
                  {activeField === "service" && (
                    <span className="inline-block w-[2px] h-5 bg-white ml-1 align-middle animate-caret" />
                  )}
                </p>

                <div className="space-y-1.5 text-xs sm:text-sm text-white/95">
                  <p
                    className={`transition-opacity duration-200 ${
                      showParaLabel ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <span className="text-white/75 font-medium">Para: </span>
                    <strong className="font-bold text-white">
                      {paraText}
                      {activeField === "para" && (
                        <span className="inline-block w-[2px] h-3.5 bg-white ml-0.5 align-middle animate-caret" />
                      )}
                    </strong>
                  </p>

                  <p
                    className={`transition-opacity duration-200 ${
                      showDeLabel ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <span className="text-white/75 font-medium">De: </span>
                    <strong className="font-bold text-white">
                      {deText}
                      {activeField === "de" && (
                        <span className="inline-block w-[2px] h-3.5 bg-white ml-0.5 align-middle animate-caret" />
                      )}
                    </strong>
                  </p>

                  {(msgText || activeField === "msg") && (
                    <p className="pt-1 text-xs sm:text-[13px] italic text-white/95 leading-relaxed">
                      “{msgText}
                      {activeField === "msg" && (
                        <span className="inline-block w-[2px] h-3.5 bg-white ml-0.5 align-middle animate-caret" />
                      )}
                      {activeField !== "msg" && "”"}
                    </p>
                  )}
                </div>
              </div>

              {/* Código abajo */}
              <div
                className={`relative z-10 mt-5 rounded-2xl border border-dashed border-white/65 bg-white/18 backdrop-blur-xs py-3 px-4 text-center transition-all duration-500 ${
                  showCode
                    ? "opacity-100 scale-100"
                    : "opacity-0 scale-95 pointer-events-none"
                }`}
              >
                <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-white/85">
                  CÓDIGO DE REGALO
                </p>
                <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold tracking-[0.18em]">
                  {giftcard.codigo}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Botón discreto mientras corre la animación / Voltear cuando termina */}
        <div className="mt-4 flex justify-center">
          {!animationDone ? (
            <button
              type="button"
              onClick={skipToComplete}
              className="text-xs font-semibold text-lumica-600 hover:underline"
            >
              Ver tarjeta completa al tiro →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsFlipped((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-lumica-200 hover:bg-lumica-50 text-lumica-600 text-xs font-bold px-4 py-1.5 shadow-2xs transition-all"
            >
              <RotateCw className="w-3.5 h-3.5" />
              {isFlipped ? "Ver frente de la tarjeta" : "Ver reverso con datos"}
            </button>
          )}
        </div>

        {/* Acciones de Descargar PDF y Enviar por WhatsApp al terminar la escritura */}
        {animationDone && (
          <div className="animate-gift-fade mt-6 rounded-3xl bg-white border border-lumica-100 shadow-soft p-5 sm:p-6 text-center space-y-5">
            <p className="text-xs text-emerald-700 flex items-center justify-center gap-1.5 flex-wrap">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>
                Respaldo listo para enviar a <strong>{giftcard.comprador_correo}</strong>
                {giftcard.para_correo ? ` y ${giftcard.para_correo}` : ""} (Demo)
              </span>
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openPrintableGiftcardPdf(giftcard)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs sm:text-sm font-bold px-6 py-3.5 shadow-pink transition-all"
              >
                <FileDown className="w-4 h-4" /> Descargar / Imprimir PDF
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(waShareText)}`}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs sm:text-sm font-bold px-6 py-3.5 shadow-md transition-all"
              >
                <MessageCircle className="w-4 h-4" /> Enviar por WhatsApp
              </a>
            </div>

            <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-center gap-3 text-xs">
              <Link
                href={`/reservar?servicio=${giftcard.servicio_id ?? ""}&promo=${giftcard.codigo}&giftcard=1${isClientSession ? "&from=mi-cuenta" : ""}`}
                className="rounded-xl bg-lumica-50 hover:bg-lumica-100 text-lumica-700 font-bold px-4 py-2.5 transition-colors"
              >
                Usar código ahora en /reservar →
              </Link>
              <button
                type="button"
                onClick={onResetNewGift}
                className="rounded-xl border border-gray-200 hover:border-lumica-300 text-ink font-semibold px-4 py-2.5 transition-colors"
              >
                Armar otro regalito
              </button>
              <Link
                href={backHref}
                className="rounded-xl border border-gray-200 hover:bg-gray-50 text-ink-muted font-semibold px-4 py-2.5 transition-colors"
              >
                {isClientSession ? "Volver a Mi Cuenta" : "Volver al inicio"}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
