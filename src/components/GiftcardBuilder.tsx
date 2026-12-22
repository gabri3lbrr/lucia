"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileDown,
  Gift,
  Landmark,
  Mail,
  MessageCircle,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { BackButton } from "./BackButton";
import { ChileanPhoneInput } from "./ChileanPhoneInput";
import { RealisticRibbonBow } from "./RealisticRibbonBow";
import { GiftcardSolicitud, NEGOCIO_LUMICA, SERVICIOS_LUMICA, Servicio, formatCLP } from "@/lib/data";
import {
  BancoTransferencia,
  addGiftcardSolicitud,
  loadDemoState,
} from "@/lib/demo-store";
import { openPrintableGiftcardPdf } from "@/lib/giftcard-pdf";

interface GiftcardBuilderProps {
  embedded?: boolean;
  onCloseGift?: () => void;
}

export function GiftcardBuilder({ embedded = false, onCloseGift }: GiftcardBuilderProps = {}) {
  const router = useRouter();
  const [servicios, setServicios] = useState<Servicio[]>(SERVICIOS_LUMICA);
  const [banco, setBanco] = useState<BancoTransferencia>(NEGOCIO_LUMICA.bancoDemo);
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [isClientSession, setIsClientSession] = useState(false);

  const backHref = isClientSession ? "/mi-cuenta" : "/";
  const backLabel = isClientSession ? "Volver a Mi Cuenta" : `Volver a ${NEGOCIO_LUMICA.nombre}`;

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const fromClient =
        params.get("from") === "mi-cuenta" ||
        window.sessionStorage.getItem("lumica_client_active") === "1";
      setIsClientSession(fromClient);
      if (!embedded) {
        const srv = params.get("servicio");
        if (srv) setSelectedServiceId(srv);
      }
    }
  }, [embedded]);

  useEffect(() => {
    const sync = () => {
      const s = loadDemoState();
      setServicios(s.servicios.filter((item) => item.activo));
      if (s.bancoTransferencia) {
        setBanco(s.bancoTransferencia);
      }
    };
    sync();
    window.addEventListener("lumica-store-updated", sync);
    return () => window.removeEventListener("lumica-store-updated", sync);
  }, []);
  const [paraNombre, setParaNombre] = useState("");
  const [paraCorreo, setParaCorreo] = useState("");
  const [deNombre, setDeNombre] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [compradorNombre, setCompradorNombre] = useState("");
  const [compradorCorreo, setCompradorCorreo] = useState("");
  const [compradorTelefono, setCompradorTelefono] = useState("");
  const [comprobanteNombre, setComprobanteNombre] = useState<string>("");

  const [paymentMethod, setPaymentMethod] = useState<"transferencia" | "online_tarjeta">(
    "transferencia"
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdGiftcard, setCreatedGiftcard] = useState<GiftcardSolicitud | null>(null);
  const createdCode = createdGiftcard?.codigo ?? null;

  // Canje rápido de Giftcard de 1 solo uso en /giftcards
  const [redeemInput, setRedeemInput] = useState("");
  const [redeemResult, setRedeemResult] = useState<{
    ok: boolean;
    message: string;
    giftcard?: GiftcardSolicitud;
  } | null>(null);

  function handleRedeemOnPage(e: React.FormEvent) {
    e.preventDefault();
    const clean = redeemInput.trim().toUpperCase();
    if (!clean) {
      setRedeemResult({
        ok: false,
        message: "Ingresa tu código de Giftcard (ej: GC-DEMO-2026).",
      });
      return;
    }
    const state = loadDemoState();
    const gc = state.giftcards.find((g) => g.codigo.toUpperCase() === clean);
    if (!gc) {
      setRedeemResult({
        ok: false,
        message: "No encontramos una Giftcard con ese código.",
      });
      return;
    }
    if (gc.estado === "canjeada") {
      setRedeemResult({
        ok: false,
        message: "Esta Giftcard ya fue canjeada e invalidada anteriormente.",
      });
      return;
    }

    setRedeemResult({
      ok: true,
      message: "¡Giftcard válida! Te llevamos directo a elegir fecha y horario disponible...",
      giftcard: gc,
    });
    setRedeemInput("");

    const params = new URLSearchParams();
    if (gc.servicio_id) params.set("servicio", gc.servicio_id);
    params.set("promo", gc.codigo);
    params.set("giftcard", "1");
    if (isClientSession) params.set("from", "mi-cuenta");
    setTimeout(() => {
      router.push(`/reservar?${params.toString()}`);
    }, 650);
  }

  const selectedService = servicios.find((s) => s.id === selectedServiceId) ?? null;

  function handleCopy(key: string, value: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedService) {
      setErrorMsg("Paso 1: Elige el servicio que quieres regalar.");
      return;
    }
    if (!paraNombre.trim()) {
      setErrorMsg("Paso 2: Ingresa el nombre de la persona que recibirá la giftcard.");
      return;
    }
    if (!compradorNombre.trim() || !compradorCorreo.trim()) {
      setErrorMsg("Paso 3: Completa tu nombre y correo para enviarte la giftcard.");
      return;
    }

    const isInstantOnline = paymentMethod === "online_tarjeta";
    const gc = addGiftcardSolicitud(
      {
        servicio_id: selectedService.id,
        servicio_nombre: selectedService.nombre,
        monto: selectedService.precio,
        para_nombre: paraNombre.trim(),
        para_correo: paraCorreo.trim() || undefined,
        de_nombre: deNombre.trim() || compradorNombre.trim(),
        mensaje: mensaje.trim() || undefined,
        comprador_nombre: compradorNombre.trim(),
        comprador_correo: compradorCorreo.trim(),
        comprador_telefono: compradorTelefono.trim() || undefined,
        comprobante_nombre: isInstantOnline
          ? "pago-webpay-online-aprobado"
          : comprobanteNombre || "comprobante-demo.pdf",
      },
      isInstantOnline
    );

    setCreatedGiftcard(gc);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleResetNewGift() {
    setCreatedGiftcard(null);
    setParaNombre("");
    setParaCorreo("");
    setDeNombre("");
    setMensaje("");
    setComprobanteNombre("");
    setErrorMsg(null);
  }

  const bankRows = [
    { key: "titular", label: "Titular", value: banco.titular },
    { key: "rut", label: "RUT", value: banco.rut },
    { key: "banco", label: "Banco", value: banco.banco },
    { key: "tipo", label: "Tipo de cuenta", value: banco.tipoCuenta },
    { key: "numero", label: "N° de cuenta", value: banco.numeroCuenta },
    { key: "correo", label: "Correo", value: banco.correo },
  ];

  function handleCopyAllBankData() {
    const fullText = [
      banco.titular,
      banco.rut,
      banco.banco,
      banco.tipoCuenta,
      banco.numeroCuenta,
      banco.correo,
    ].join("\n");
    handleCopy("all_bank", fullText);
  }

  // ================= CELEBRACIÓN AL COMPLETAR LA GIFTCARD =================
  if (createdGiftcard) {
    const waShareText =
      `¡Hola ${createdGiftcard.para_nombre}! Te tengo un regalito especial de Lumica Beauty:\n\n` +
      `Giftcard: ${createdGiftcard.servicio_nombre} (${formatCLP(createdGiftcard.monto)})\n` +
      `De parte de: ${createdGiftcard.de_nombre}\n` +
      (createdGiftcard.mensaje ? `Mensaje: "${createdGiftcard.mensaje}"\n` : "") +
      `Código para canjear: ${createdGiftcard.codigo}\n\n` +
      `Puedes agendar tu hora en Lumica Beauty Ovalle cuando quieras.`;

    return (
      <div className="min-h-screen bg-lumica-hero pb-20">
        <header className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-4 flex items-center justify-between gap-3">
          <BackButton href={backHref} label={isClientSession ? "Volver a Mi Cuenta" : "Volver al inicio"} />
          <span className="inline-flex items-center gap-1.5 font-semibold text-xs sm:text-sm text-lumica-600">
            <Gift className="w-4 h-4" /> Regalito listo
          </span>
        </header>

        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4">
          <div className="animate-gift-celebrate relative rounded-[32px] bg-white border-2 border-lumica-200 shadow-2xl shadow-lumica-500/15 p-6 sm:p-10 text-center overflow-hidden">
            {/* Destellos celebratorios */}
            <Sparkles className="pointer-events-none absolute top-6 left-8 w-6 h-6 text-lumica-400 animate-gift-sparkle" />
            <Sparkles className="pointer-events-none absolute top-8 right-10 w-6 h-6 text-amber-400 animate-gift-sparkle" />

            {/* Cajita de regalo envuelta con el moño realista */}
            <div className="relative mx-auto w-28 h-28 rounded-3xl bg-giftcard-gradient shadow-xl shadow-lumica-500/30 flex items-center justify-center mb-5 animate-gift-float overflow-visible">
              {/* Listón horizontal */}
              <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-5 bg-gradient-to-b from-[#FCE7F3] via-white to-[#F9A8D4] shadow-xs" />
              {/* Listón vertical */}
              <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-5 bg-gradient-to-r from-[#FCE7F3] via-white to-[#F9A8D4] shadow-xs" />
              {/* Moño realista centrado */}
              <div className="pointer-events-none relative z-10 -mt-1">
                <RealisticRibbonBow className="w-24 h-20" />
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold px-3.5 py-1">
              <CheckCircle2 className="w-4 h-4" />
              {createdGiftcard.estado === "aprobada"
                ? "Pago aprobado y Giftcard emitida"
                : "Solicitud enviada correctamente"}
            </span>

            <h1 className="mt-4 font-serif text-3xl sm:text-4xl font-bold text-ink">
              ¡Listo! Acá está tu regalito
            </h1>
            <p className="mt-2 text-sm text-ink-muted max-w-lg mx-auto">
              Tu Giftcard para <strong className="text-ink">{createdGiftcard.para_nombre}</strong>{" "}
              ya quedó generada y lista para entregar.
            </p>

            {/* Tarjeta Giftcard final emitida */}
            <div className="mt-7 max-w-md mx-auto text-left relative overflow-hidden rounded-3xl bg-giftcard-gradient p-6 text-white shadow-2xl shadow-lumica-500/30">
              <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/15" />
              <div className="pointer-events-none absolute -bottom-12 -left-10 w-36 h-36 rounded-full bg-white/10" />

              <div className="relative flex items-center justify-between gap-2">
                <span className="font-bold text-sm">{NEGOCIO_LUMICA.nombre}</span>
                <span className="text-[10px] font-semibold tracking-[0.22em] uppercase text-white/85">
                  GIFTCARD
                </span>
              </div>

              <div className="relative mt-4">
                <p className="text-xl font-extrabold leading-tight">
                  {createdGiftcard.servicio_nombre}
                </p>
                <p className="mt-1 text-sm font-semibold text-white/90">
                  Valor: {formatCLP(createdGiftcard.monto)}
                </p>
                <div className="mt-3 space-y-0.5 text-xs text-white/95">
                  <p>
                    <span className="text-white/75">Para: </span>
                    <strong>{createdGiftcard.para_nombre}</strong>
                  </p>
                  <p>
                    <span className="text-white/75">De: </span>
                    <strong>{createdGiftcard.de_nombre}</strong>
                  </p>
                  {createdGiftcard.mensaje && (
                    <p className="pt-1 italic text-white/90">“{createdGiftcard.mensaje}”</p>
                  )}
                </div>
              </div>

              <div className="relative mt-5 rounded-2xl border border-dashed border-white/60 bg-white/15 py-3 px-4 text-center">
                <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-white/80">
                  CÓDIGO DE REGALO
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold tracking-[0.18em]">
                  {createdGiftcard.codigo}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs text-emerald-700 flex items-center justify-center gap-1.5">
              <Mail className="w-3.5 h-3.5" /> Respaldo enviado a{" "}
              <strong>{createdGiftcard.comprador_correo}</strong>
              {createdGiftcard.para_correo ? ` y ${createdGiftcard.para_correo}` : ""} (Demo)
            </p>

            {/* Acciones principales del regalito */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openPrintableGiftcardPdf(createdGiftcard)}
                className="inline-flex items-center gap-2 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs sm:text-sm font-bold px-5 py-3 shadow-pink transition-all"
              >
                <FileDown className="w-4 h-4" /> Descargar / Imprimir PDF
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(waShareText)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs sm:text-sm font-bold px-5 py-3 shadow-md transition-all"
              >
                <MessageCircle className="w-4 h-4" /> Enviar por WhatsApp
              </a>
            </div>

            <div className="mt-5 pt-5 border-t border-gray-100 flex flex-wrap items-center justify-center gap-3 text-xs">
              <Link
                href={`/reservar?promo=${createdGiftcard.codigo}&giftcard=1${isClientSession ? "&from=mi-cuenta" : ""}`}
                className="rounded-xl bg-lumica-50 hover:bg-lumica-100 text-lumica-700 font-bold px-4 py-2.5 transition-colors"
              >
                Probar código en /reservar →
              </Link>
              <button
                type="button"
                onClick={handleResetNewGift}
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
        </div>
      </div>
    );
  }

  return (
    <div className={embedded ? "bg-transparent" : "min-h-screen bg-[#F8F9FB] pb-20"}>
      {/* Top Bar con botón de regreso visible + botón Cancelar regalito */}
      {!embedded && (
        <header className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-4 flex flex-wrap items-center justify-between gap-3">
          <BackButton href={backHref} label={backLabel} />
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-bold px-4 py-2 transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            {isClientSession ? "Volver a Mi Cuenta" : "Cancelar regalito"}
          </Link>
        </header>
      )}

      <div className={embedded ? "" : "max-w-6xl mx-auto px-4 sm:px-6 pt-4"}>
        {embedded ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-lumica-100">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-lumica-500">
                REGALITO ABIERTO · ARMA TU GIFTCARD
              </p>
              <h3 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-ink">
                Completa tu Giftcard de {NEGOCIO_LUMICA.nombre}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-ink-muted">
                Elige el servicio, personaliza el mensaje y genera tu tarjeta de regalo al instante.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/giftcards"
                className="inline-flex items-center gap-1.5 rounded-xl border border-lumica-200 bg-white hover:bg-lumica-50 text-lumica-700 text-xs font-semibold px-3 py-2 transition-colors"
              >
                Pantalla completa <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              {onCloseGift && (
                <button
                  type="button"
                  onClick={onCloseGift}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-3.5 py-2 shadow-pink transition-all"
                >
                  <X className="w-4 h-4" />
                  Cerrar regalito
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <h1 className="font-sans text-3xl sm:text-4xl font-bold text-ink">
              Regala {NEGOCIO_LUMICA.nombreConEmoji}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-ink-muted max-w-3xl">
              Arma tu giftcard, transfiere y sube el comprobante. Cuando el local confirme el pago, la
              giftcard llega por correo y dura 1 mes.
            </p>

            {/* Bloque para CANJEAR una Giftcard existente (redirige directo a fecha y hora disponible) */}
            <div
              id="canjear-giftcard"
              className="mt-6 rounded-2xl bg-white border border-lumica-200 p-4 sm:p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                    ¿RECIBISTE UNA GIFTCARD?
                  </p>
                  <p className="text-sm font-bold text-ink">
                    Canjea tu código aquí y elige directo tu día y horario disponible
                  </p>
                </div>
              </div>
              <form onSubmit={handleRedeemOnPage} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={redeemInput}
                  onChange={(e) => {
                    setRedeemInput(e.target.value.toUpperCase());
                    setRedeemResult(null);
                  }}
                  placeholder="Ingresa tu código (ej: GC-DEMO-2026)"
                  className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-mono font-bold uppercase outline-none focus:border-lumica-400"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs sm:text-sm font-bold px-5 py-2.5 shadow-pink shrink-0"
                >
                  <Gift className="w-4 h-4" /> Canjear y elegir hora
                </button>
              </form>
              {redeemResult && (
                <div
                  className={`rounded-xl border px-4 py-3 text-xs space-y-2 ${
                    redeemResult.ok
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-rose-50 border-rose-200 text-rose-700"
                  }`}
                >
                  <p className="font-bold">{redeemResult.message}</p>
                  {redeemResult.ok && redeemResult.giftcard && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span>
                        Servicio incluido: <strong>{redeemResult.giftcard.servicio_nombre}</strong> (
                        {formatCLP(redeemResult.giftcard.monto)} → $0) · Código{" "}
                        <code className="font-mono font-bold">{redeemResult.giftcard.codigo}</code>
                      </span>
                      <Link
                        href={`/reservar?servicio=${redeemResult.giftcard.servicio_id ?? ""}&promo=${encodeURIComponent(redeemResult.giftcard.codigo)}&giftcard=1`}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5"
                      >
                        Elegir fecha y hora →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        <div className={`${embedded ? "mt-6" : "mt-8"} grid grid-cols-1 lg:grid-cols-12 gap-8 items-start`}>
          {/* LEFT COLUMN: 4 Step Cards (matching Screenshots 4, 5, 6) */}
          <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
            {/* Step 1: ¿Qué quieres regalar? */}
            <section className="rounded-2xl bg-white border border-gray-100 shadow-xs p-5 sm:p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <span className="w-6 h-6 rounded-full bg-lumica-500 text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h2 className="font-bold text-sm sm:text-base text-ink">¿Qué quieres regalar?</h2>
              </div>

              <div className="space-y-2.5">
                {servicios.map((s) => {
                  const active = selectedServiceId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedServiceId(s.id)}
                      className={`w-full rounded-xl px-4 py-3 text-left flex items-center justify-between gap-4 border transition-all ${
                        active
                          ? "bg-lumica-50 border-lumica-500 ring-1 ring-lumica-400"
                          : "bg-white border-gray-200/80 hover:border-lumica-300"
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-medium text-ink">{s.nombre}</span>
                      <span className="text-xs sm:text-sm font-bold text-lumica-500 shrink-0">
                        {formatCLP(s.precio)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: ¿Para quién es? */}
            <section className="rounded-2xl bg-white border border-gray-100 shadow-xs p-5 sm:p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <span className="w-6 h-6 rounded-full bg-lumica-500 text-white text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h2 className="font-bold text-sm sm:text-base text-ink">¿Para quién es?</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1">Nombre *</label>
                  <input
                    type="text"
                    value={paraNombre}
                    onChange={(e) => setParaNombre(e.target.value)}
                    placeholder="Nombre de quien recibe"
                    className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1">
                    Su correo (opcional)
                  </label>
                  <input
                    type="email"
                    value={paraCorreo}
                    onChange={(e) => setParaCorreo(e.target.value)}
                    placeholder="Se la enviamos también"
                    className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1">
                    Firma (De)
                  </label>
                  <input
                    type="text"
                    value={deNombre}
                    onChange={(e) => setDeNombre(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Mensaje (opcional)
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={mensaje}
                  onChange={(e) => setMensaje(e.target.value)}
                  placeholder="¡Feliz cumpleaños! Disfruta tu sesión"
                  className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none px-3.5 py-2.5 text-sm resize-none"
                />
                <p className="text-[11px] text-ink-subtle mt-1">{mensaje.length}/300</p>
              </div>
            </section>

            {/* Step 3: Tus datos */}
            <section className="rounded-2xl bg-white border border-gray-100 shadow-xs p-5 sm:p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <span className="w-6 h-6 rounded-full bg-lumica-500 text-white text-xs font-bold flex items-center justify-center">
                  3
                </span>
                <h2 className="font-bold text-sm sm:text-base text-ink">Tus datos</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1">
                    Tu nombre *
                  </label>
                  <input
                    type="text"
                    value={compradorNombre}
                    onChange={(e) => setCompradorNombre(e.target.value)}
                    placeholder="Tu nombre completo"
                    className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1">
                    Tu correo *
                  </label>
                  <input
                    type="email"
                    value={compradorCorreo}
                    onChange={(e) => setCompradorCorreo(e.target.value)}
                    placeholder="Acá te llega la giftcard"
                    className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <ChileanPhoneInput
                    value={compradorTelefono}
                    onChange={setCompradorTelefono}
                    label="Teléfono"
                    required={false}
                    placeholder="Ej: 9 8765 4321"
                  />
                </div>
              </div>
            </section>

            {/* Step 4: Medio de pago (Transferencia o Tarjeta Online Webpay/MercadoPago Demo) */}
            <section className="rounded-2xl bg-white border border-gray-100 shadow-xs p-5 sm:p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <span className="w-6 h-6 rounded-full bg-lumica-500 text-white text-xs font-bold flex items-center justify-center">
                  4
                </span>
                <h2 className="font-bold text-sm sm:text-base text-ink">Elige cómo pagar</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("transferencia")}
                  className={`rounded-xl p-3.5 text-left border flex items-center gap-2.5 transition-all ${
                    paymentMethod === "transferencia"
                      ? "bg-lumica-50 border-lumica-500 ring-1 ring-lumica-400"
                      : "bg-white border-gray-200 hover:border-lumica-300"
                  }`}
                >
                  <Landmark className="w-5 h-5 text-lumica-500 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-ink">Transferencia ($0 comisión)</p>
                    <p className="text-[11px] text-ink-muted">Sube el comprobante</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("online_tarjeta")}
                  className={`rounded-xl p-3.5 text-left border flex items-center gap-2.5 transition-all ${
                    paymentMethod === "online_tarjeta"
                      ? "bg-lumica-50 border-lumica-500 ring-1 ring-lumica-400"
                      : "bg-white border-gray-200 hover:border-lumica-300"
                  }`}
                >
                  <CreditCard className="w-5 h-5 text-lumica-500 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-ink">Tarjeta Online (Webpay / MP)</p>
                    <p className="text-[11px] text-ink-muted">Aprobación y envío PDF al tiro</p>
                  </div>
                </button>
              </div>

              <div className="flex items-center justify-between pb-3 mb-2 border-b border-gray-100">
                <span className="text-sm text-ink-muted">Total a pagar</span>
                <span className="font-serif text-2xl font-bold text-lumica-500">
                  {selectedService ? formatCLP(selectedService.precio) : "—"}
                </span>
              </div>

              {paymentMethod === "transferencia" ? (
                <>
                  {/* Botón rápido: Copiar todos los datos para pegado inteligente en app bancaria */}
                  <div className="mb-3">
                    <button
                      type="button"
                      onClick={handleCopyAllBankData}
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-bold transition-all ${
                        copiedKey === "all_bank"
                          ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                          : "bg-lumica-50 hover:bg-lumica-100 border-lumica-200 text-lumica-700"
                      }`}
                    >
                      {copiedKey === "all_bank" ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-600" />
                          ¡Todos los datos copiados! Pégalos en tu app bancaria
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copiar todos los datos de transferencia
                        </>
                      )}
                    </button>
                  </div>

                  <dl className="divide-y divide-gray-100 text-xs sm:text-sm">
                    {bankRows.map((row) => (
                      <div key={row.key} className="py-2.5 flex items-center justify-between gap-3">
                        <dt className="text-ink-subtle">{row.label}</dt>
                        <dd className="flex items-center gap-3">
                          <span className="font-semibold text-ink">{row.value}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(row.key, row.value)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-lumica-600 transition-colors"
                          >
                            {copiedKey === row.key ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                <span className="text-emerald-600">Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copiar</span>
                              </>
                            )}
                          </button>
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-5 pt-4 border-t border-gray-100">
                    <label className="block text-xs font-semibold text-ink mb-2">
                      Comprobante de la transferencia *
                    </label>
                    <label className="flex items-center gap-3 rounded-xl border border-dashed border-gray-300 hover:border-lumica-400 bg-gray-50/70 px-4 py-3 cursor-pointer transition-colors">
                      <Upload className="w-4 h-4 text-lumica-500 shrink-0" />
                      <span className="text-xs text-ink-muted truncate">
                        {comprobanteNombre || "Seleccionar archivo · Foto o PDF, hasta 8 MB"}
                      </span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) => setComprobanteNombre(e.target.files?.[0]?.name || "")}
                      />
                    </label>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl bg-lumica-50/70 border border-lumica-200 p-4 text-xs text-ink space-y-2">
                  <p className="font-bold text-lumica-700">
                    Pago instantáneo con Débito / Crédito (Simulador Webpay Plus / Mercado Pago)
                  </p>
                  <p className="text-ink-muted leading-relaxed">
                    En producción este botón redirige a la pasarela segura de Transbank Webpay Plus
                    o Mercado Pago. Al confirmarse el pago, el sistema emite automáticamente el
                    código único y envía la Giftcard en PDF al correo{" "}
                    <strong>{compradorCorreo || "del comprador"}</strong>
                    {paraCorreo ? ` y a ${paraCorreo}` : ""}.
                  </p>
                </div>
              )}
            </section>

            {errorMsg && (
              <p className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
                {errorMsg}
              </p>
            )}

            <div className="space-y-3">
              <button
                type="submit"
                className="w-full rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold text-sm py-4 shadow-pink transition-all"
              >
                {paymentMethod === "online_tarjeta"
                  ? "Pagar con Tarjeta Online y recibir mi regalito"
                  : "Completar Giftcard y recibir mi regalito"}
              </button>
              <Link
                href={backHref}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-ink-muted font-semibold text-xs sm:text-sm py-3 transition-colors"
              >
                <X className="w-4 h-4" />
                {isClientSession
                  ? "Cancelar regalito y volver a Mi Cuenta"
                  : "Cancelar regalito y volver al inicio"}
              </Link>
              <p className="text-center text-xs text-ink-subtle">
                {paymentMethod === "online_tarjeta"
                  ? "La giftcard y su PDF se envían al correo inmediatamente al aprobar el pago."
                  : `La giftcard se envía por correo cuando ${NEGOCIO_LUMICA.nombre} confirma el pago.`}
              </p>
            </div>
          </form>

          {/* RIGHT COLUMN: Sticky Live Pink Gradient Giftcard Preview (Screenshots 4-6) */}
          <aside className="lg:col-span-5 lg:sticky lg:top-8">
            <div className="relative overflow-hidden rounded-3xl bg-giftcard-gradient p-6 sm:p-7 text-white shadow-2xl shadow-lumica-500/30">
              {/* Decorative translucent circles matching screenshot 4 */}
              <div
                className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/15"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-16 -left-10 w-44 h-44 rounded-full bg-white/10"
                aria-hidden="true"
              />

              <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-white flex flex-col items-center justify-center leading-none shadow-sm">
                    <span className="font-serif text-[8px] font-bold text-lumica-600 tracking-wider">
                      LUMICA
                    </span>
                    <span className="text-[7px] text-lumica-500">Beauty</span>
                  </div>
                  <span className="font-bold text-sm sm:text-base">
                    {NEGOCIO_LUMICA.nombreConEmoji}
                  </span>
                </div>
                <span className="text-[10px] font-semibold tracking-[0.22em] uppercase text-white/85">
                  GIFTCARD
                </span>
              </div>

              <div className="relative mt-6">
                <p className="text-xl sm:text-2xl font-extrabold leading-tight">
                  {selectedService ? selectedService.nombre : "Elige qué regalar"}
                </p>
                {selectedService && (
                  <p className="mt-1 text-sm font-semibold text-white/90">
                    Valor: {formatCLP(selectedService.precio)}
                  </p>
                )}

                <div className="mt-4 space-y-1 text-xs sm:text-sm text-white/90">
                  <p>
                    <span className="text-white/75">Para </span>
                    <span className="font-semibold">{paraNombre.trim() || "..."}</span>
                  </p>
                  <p>
                    <span className="text-white/75">De </span>
                    <span className="font-semibold">
                      {deNombre.trim() || compradorNombre.trim() || "..."}
                    </span>
                  </p>
                  {mensaje.trim() && (
                    <p className="pt-1 text-xs italic text-white/90 line-clamp-2">
                      “{mensaje.trim()}”
                    </p>
                  )}
                </div>
              </div>

              <div className="relative mt-6 rounded-2xl border border-dashed border-white/55 bg-white/15 backdrop-blur-xs py-3.5 px-4 text-center">
                <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-white/80">
                  CÓDIGO
                </p>
                <p className="mt-1 font-mono text-base sm:text-lg font-bold tracking-[0.18em]">
                  {createdCode || "GC-••••-••••"}
                </p>
              </div>
            </div>

            <p className="mt-3 text-center text-xs text-ink-subtle">Así se verá tu giftcard</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
