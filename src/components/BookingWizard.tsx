"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gift,
  Info,
  MessageCircle,
  Sparkles,
  Tag,
  Ticket,
  UserCheck,
  X,
} from "lucide-react";
import { BackButton } from "./BackButton";
import { ChileanPhoneInput } from "./ChileanPhoneInput";
import { KawaiiBloomProgress } from "./KawaiiBloomProgress";
import {
  Cita,
  NEGOCIO_LUMICA,
  Profesional,
  SERVICIOS_LUMICA,
  ServiceCategory,
  formatCLP,
} from "@/lib/data";
import {
  addDays,
  buildAdminAlertText,
  buildClientConfirmationText,
  buildSameDayReminderText,
  buildWhatsAppAdminLink,
  formatChileanDate,
  formatFriendlyDate,
  getMondayOfWeek,
  getWeekAvailability,
} from "@/lib/booking-engine";
import {
  DemoStoreState,
  createAtomicBooking,
  evaluatePromoCode,
  isCouponAvailable,
  loadDemoState,
} from "@/lib/demo-store";

const MOBILE_SRV_PER_PAGE = 6;

export function BookingWizard() {
  const searchParams = useSearchParams();
  const initialServiceId = searchParams.get("servicio");
  const initialProfId = searchParams.get("profesional");
  const initialPromo = searchParams.get("promo");
  const fromClientPortal = searchParams.get("from") === "mi-cuenta";
  const fromGiftcardParam = searchParams.get("giftcard") === "1";

  const [store, setStore] = useState<DemoStoreState | null>(null);
  const [isClientLoggedIn, setIsClientLoggedIn] = useState(fromClientPortal);
  const returnToClient = fromClientPortal || isClientLoggedIn;
  const backHref = returnToClient ? "/mi-cuenta" : "/";
  const backLabel = returnToClient ? "Volver a Mi Cuenta" : "Volver al inicio";
  const [showServicePickerInGiftMode, setShowServicePickerInGiftMode] = useState(false);
  const [filter, setFilter] = useState<"Todos" | ServiceCategory>("Todos");
  const [mobileSrvPage, setMobileSrvPage] = useState(0);
  const [mobileDayOffset, setMobileDayOffset] = useState(0); // 0 = lun-mié, 3 = jue-sáb

  const serviceSectionRef = useRef<HTMLDivElement | null>(null);
  const daySectionRef = useRef<HTMLDivElement | null>(null);
  const slotSectionRef = useRef<HTMLDivElement | null>(null);
  const datosSectionRef = useRef<HTMLDivElement | null>(null);
  const hasAutoScrolledGiftRef = useRef(false);

  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    initialServiceId ?? ""
  );
  const [selectedProfId, setSelectedProfId] = useState<string>(
    initialProfId ?? NEGOCIO_LUMICA.especialista.id
  );
  const [weekStart, setWeekStart] = useState<Date>(() => getMondayOfWeek(new Date()));
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<string>("");

  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteTelefono, setClienteTelefono] = useState("");
  const [clienteCorreo, setClienteCorreo] = useState("");
  const [notas, setNotas] = useState("");

  const [promoInput, setPromoInput] = useState("");
  const [pendingCouponCode, setPendingCouponCode] = useState<string | null>(null);
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discount: number;
    label: string;
    isGiftcard?: boolean;
  } | null>(null);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [giftcardRedirectHint, setGiftcardRedirectHint] = useState(false);

  const [waitlistDate, setWaitlistDate] = useState<string | null>(null);
  const [waitlistSuccess, setWaitlistSuccess] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedCita, setConfirmedCita] = useState<Cita | null>(null);

  useEffect(() => {
    const checkSession = () => {
      if (typeof window === "undefined") return;
      const active =
        fromClientPortal || window.sessionStorage.getItem("lumica_client_active") === "1";
      setIsClientLoggedIn(active);
    };
    checkSession();
  }, [fromClientPortal]);

  useEffect(() => {
    const sync = () => {
      const s = loadDemoState();
      setStore(s);
      const activeProfs = s.profesionales.filter((p) => p.activo);
      if (
        activeProfs.length > 0 &&
        !activeProfs.some((p) => p.id === selectedProfId)
      ) {
        setSelectedProfId(activeProfs[0].id);
      }
    };
    sync();
    window.addEventListener("lumica-store-updated", sync);
    return () => window.removeEventListener("lumica-store-updated", sync);
  }, [selectedProfId]);

  // Auto-rellena datos de la clienta cuando tiene sesión iniciada en /mi-cuenta
  useEffect(() => {
    if (!isClientLoggedIn || !store?.clientProfile) return;
    const p = store.clientProfile;
    setClienteNombre((prev) => (prev.trim() ? prev : p.nombre));
    setClienteCorreo((prev) => (prev.trim() ? prev : p.correo));
    setClienteTelefono((prev) => {
      if (prev.replace(/\D/g, "").length === 9) return prev;
      const digits = p.telefono.replace(/\D/g, "");
      const local9 = digits.startsWith("56") ? digits.slice(2, 11) : digits.slice(0, 9);
      return local9;
    });
  }, [isClientLoggedIn, store]);

  const activeServicios = useMemo(
    () => (store?.servicios ?? SERVICIOS_LUMICA).filter((s) => s.activo),
    [store]
  );

  const activeProfesionales: Profesional[] = useMemo(() => {
    if (store?.profesionales) {
      return store.profesionales.filter((p) => p.activo);
    }
    return [
      {
        id: NEGOCIO_LUMICA.especialista.id,
        nombre: NEGOCIO_LUMICA.especialista.nombre,
        nombreCorto: NEGOCIO_LUMICA.especialista.nombreCorto,
        rol: "Especialista Principal",
        experiencia: NEGOCIO_LUMICA.especialista.experiencia,
        especialidades: NEGOCIO_LUMICA.especialista.especialidades,
        bio: NEGOCIO_LUMICA.especialista.bio,
        fotoUrl: NEGOCIO_LUMICA.especialista.fotoUrl,
        activo: true,
      },
    ];
  }, [store]);

  const selectedProf = useMemo(
    () => activeProfesionales.find((p) => p.id === selectedProfId) ?? activeProfesionales[0],
    [activeProfesionales, selectedProfId]
  );

  const selectedService = useMemo(
    () => activeServicios.find((s) => s.id === selectedServiceId) ?? null,
    [activeServicios, selectedServiceId]
  );

  // Detecta si la reserva proviene del canje dedicado de una Giftcard (/giftcards o /mi-cuenta)
  const activeGiftcard = useMemo(() => {
    if (!store || !initialPromo) return null;
    const clean = initialPromo.trim().toUpperCase();
    const gc = store.giftcards.find((g) => g.codigo.toUpperCase() === clean);
    if (!gc || gc.estado === "canjeada") return null;
    return gc;
  }, [store, initialPromo]);

  const isGiftcardMode = Boolean(activeGiftcard || (fromGiftcardParam && initialPromo));

  // Si llegó por Giftcard sin servicio en URL pero la Giftcard trae servicio_id, lo preseleccionamos
  useEffect(() => {
    if (!activeGiftcard) return;
    if (!selectedServiceId && activeGiftcard.servicio_id) {
      setSelectedServiceId(activeGiftcard.servicio_id);
    }
  }, [activeGiftcard, selectedServiceId]);

  // Cupones disponibles de la clienta logueada (SOLO cupones, NUNCA Giftcards)
  const availableClientCoupons = useMemo(() => {
    if (!store || !isClientLoggedIn) return [];
    const email = store.clientProfile.correo.toLowerCase();
    const nombre = store.clientProfile.nombre.toLowerCase();
    const list: {
      codigo: string;
      titulo: string;
      etiqueta: string;
      validoHasta?: string;
      origen?: string;
    }[] = [];
    const seen = new Set<string>();

    for (const c of store.cuponesAdmin) {
      if (!isCouponAvailable(c)) continue;
      const target = (c.asignadoA ?? "todas").toLowerCase();
      if (target !== "todas" && target !== email && target !== nombre) continue;
      const key = c.codigo.toUpperCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        codigo: c.codigo,
        titulo: c.titulo,
        etiqueta: c.tipo === "porcentaje" ? `-${c.valor}%` : `-${formatCLP(c.valor)}`,
        validoHasta: c.validoHasta,
        origen: c.origen,
      });
    }

    for (const pc of store.clientProfile.cupones) {
      if (pc.usado) continue;
      const key = pc.codigo.toUpperCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        codigo: pc.codigo,
        titulo: pc.titulo,
        etiqueta: pc.descuentoClp > 0 ? `-${formatCLP(pc.descuentoClp)}` : "Beneficio",
      });
    }

    return list;
  }, [store, isClientLoggedIn]);

  // Auto-aplica la Giftcard o cupón preseleccionado desde URL (/giftcards o /mi-cuenta)
  useEffect(() => {
    if (!store || !selectedService) return;
    const codeToTry = appliedPromo ? null : pendingCouponCode ?? initialPromo;
    if (!codeToTry) return;
    const res = evaluatePromoCode(store, codeToTry, selectedService.precio);
    if (res.valid) {
      const isGc = store.giftcards.some(
        (g) => g.codigo.toUpperCase() === res.code.toUpperCase()
      );
      setAppliedPromo({
        code: res.code,
        discount: res.discount,
        label: res.label,
        isGiftcard: isGc,
      });
      setPromoMsg(isGc ? `Giftcard aplicada: ${res.label}` : `¡Cupón ${res.code} aplicado! (${res.label})`);
      setPendingCouponCode(null);
    } else if (initialPromo && !pendingCouponCode) {
      setPromoMsg(res.error);
    }
  }, [store, selectedService, initialPromo, appliedPromo, pendingCouponCode]);

  // Recalcula el descuento si cambia el servicio y ya había un cupón/giftcard aplicado
  useEffect(() => {
    if (!store || !selectedService || !appliedPromo) return;
    const res = evaluatePromoCode(store, appliedPromo.code, selectedService.precio);
    if (res.valid && res.discount !== appliedPromo.discount) {
      setAppliedPromo((prev) =>
        prev ? { ...prev, discount: res.discount, label: res.label } : prev
      );
    }
  }, [store, selectedService, appliedPromo]);

  // En Modo Giftcard, baja directo a elegir fecha y horario disponible
  useEffect(() => {
    if (!isGiftcardMode || !selectedService || hasAutoScrolledGiftRef.current) return;
    hasAutoScrolledGiftRef.current = true;
    const t = setTimeout(() => {
      daySectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 250);
    return () => clearTimeout(t);
  }, [isGiftcardMode, selectedService]);

  const filteredServices = useMemo(
    () =>
      filter === "Todos"
        ? activeServicios
        : activeServicios.filter((s) => s.categoria === filter),
    [filter, activeServicios]
  );

  const totalMobileSrvPages = Math.max(
    1,
    Math.ceil(filteredServices.length / MOBILE_SRV_PER_PAGE)
  );
  const safeMobileSrvPage = Math.min(mobileSrvPage, totalMobileSrvPages - 1);
  const mobileServicesSlice = filteredServices.slice(
    safeMobileSrvPage * MOBILE_SRV_PER_PAGE,
    (safeMobileSrvPage + 1) * MOBILE_SRV_PER_PAGE
  );

  const weekDays = useMemo(() => {
    if (!selectedService || !store) return [];
    return getWeekAvailability({
      weekStart,
      servicio: selectedService,
      horarios: selectedProf?.horariosPropios ?? store.horarios,
      citas: store.citas,
      bloqueos: store.bloqueos,
      profesionalId: selectedProf?.id,
      profesionalNombre: selectedProf?.nombre,
    });
  }, [weekStart, selectedService, store, selectedProf]);

  const mobileWeekDays = useMemo(
    () => weekDays.slice(mobileDayOffset, mobileDayOffset + 3),
    [weekDays, mobileDayOffset]
  );

  const activeDayObj = useMemo(
    () => weekDays.find((d) => d.fecha === selectedDate) ?? null,
    [weekDays, selectedDate]
  );

  const progressPct = useMemo(() => {
    if (confirmedCita) return 100;
    let p = 0;
    if (selectedService) p += 25;
    if (selectedDate) p += 25;
    if (selectedSlot) p += 25;
    if (clienteNombre.trim().length >= 3 && clienteTelefono.replace(/\D/g, "").length === 9) p += 25;
    return p;
  }, [selectedService, selectedDate, selectedSlot, clienteNombre, clienteTelefono, confirmedCita]);

  const finalPrice = useMemo(() => {
    if (!selectedService) return 0;
    if (!appliedPromo) return selectedService.precio;
    return Math.max(0, selectedService.precio - appliedPromo.discount);
  }, [selectedService, appliedPromo]);

  function handleSelectService(id: string) {
    setSelectedServiceId(id);
    setSelectedDate("");
    setSelectedSlot("");
    setErrorMsg(null);
  }

  function handleSelectProf(id: string) {
    setSelectedProfId(id);
    setSelectedDate("");
    setSelectedSlot("");
    setErrorMsg(null);
  }

  function handleMobileDaysPrev() {
    if (mobileDayOffset >= 3) {
      setMobileDayOffset(0);
    } else {
      setWeekStart((w) => addDays(w, -7));
      setMobileDayOffset(3);
      setSelectedDate("");
      setSelectedSlot("");
    }
  }

  function handleMobileDaysNext() {
    if (mobileDayOffset < 3) {
      setMobileDayOffset(3);
    } else {
      setWeekStart((w) => addDays(w, 7));
      setMobileDayOffset(0);
      setSelectedDate("");
      setSelectedSlot("");
    }
  }

  function handleApplyPromo(explicitCode?: string) {
    setGiftcardRedirectHint(false);
    const rawCode = (explicitCode ?? promoInput).trim().toUpperCase();
    if (!rawCode) {
      setPromoMsg("Ingresa un código de cupón.");
      return;
    }

    // Separación estricta: las Giftcards se canjean aparte (/giftcards o /mi-cuenta) para ir directo a fecha y hora
    const isGiftcardCode =
      rawCode.startsWith("GC-") ||
      Boolean(store?.giftcards.some((g) => g.codigo.toUpperCase() === rawCode));
    if (isGiftcardCode) {
      setAppliedPromo(null);
      setGiftcardRedirectHint(true);
      setPromoMsg(
        "Las Giftcards se canjean en su sección dedicada para llevarte directo a elegir tu fecha y hora."
      );
      return;
    }

    if (!selectedService || !store) {
      setPendingCouponCode(rawCode);
      setPromoMsg(`Cupón ${rawCode} listo: se aplicará automáticamente al elegir tu servicio.`);
      return;
    }

    const res = evaluatePromoCode(store, rawCode, selectedService.precio);
    if (!res.valid) {
      setAppliedPromo(null);
      setPromoMsg(res.error);
      return;
    }
    setAppliedPromo({
      code: res.code,
      discount: res.discount,
      label: res.label,
      isGiftcard: false,
    });
    setPromoInput("");
    setPromoMsg(`¡Cupón ${res.code} aplicado! (${res.label})`);
  }

  function handleToggleClientCoupon(code: string) {
    if (appliedPromo && appliedPromo.code.toUpperCase() === code.toUpperCase()) {
      setAppliedPromo(null);
      setPendingCouponCode(null);
      setPromoMsg("Cupón retirado.");
      return;
    }
    handleApplyPromo(code);
  }

  function handleRemovePromo() {
    setAppliedPromo(null);
    setPendingCouponCode(null);
    setPromoMsg(null);
    setGiftcardRedirectHint(false);
  }

  function handleConfirm() {
    setErrorMsg(null);
    if (!selectedService || !selectedDate || !selectedSlot) {
      setErrorMsg("Completa los pasos de servicio, día y hora para confirmar tu reserva.");
      return;
    }
    if (clienteNombre.trim().length < 2) {
      setErrorMsg("Por favor ingresa tu nombre completo.");
      return;
    }
    const cleanPhone9 = clienteTelefono.replace(/\D/g, "");
    if (cleanPhone9.length !== 9) {
      setErrorMsg("Tu número de WhatsApp debe tener exactamente 9 dígitos (ej: 9 8765 4321).");
      return;
    }

    const res = createAtomicBooking({
      servicioId: selectedService.id,
      profesionalId: selectedProf?.id,
      profesionalNombre: selectedProf?.nombre,
      fecha: selectedDate,
      horaInicio: selectedSlot,
      clienteNombre,
      clienteTelefono: `+56 ${cleanPhone9.slice(0, 1)} ${cleanPhone9.slice(1, 5)} ${cleanPhone9.slice(5)}`,
      clienteCorreo,
      notas,
      codigoPromo: appliedPromo?.code,
    });

    if (!res.ok) {
      setErrorMsg(res.error);
      setStore(loadDemoState());
      return;
    }

    setConfirmedCita(res.cita);
    setStore(loadDemoState());
  }

  const weekLabel = useMemo(() => {
    const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    return `Semana del lun, ${weekStart.getDate()} ${meses[weekStart.getMonth()]}`;
  }, [weekStart]);

  if (confirmedCita && selectedService) {
    const waUrl = buildWhatsAppAdminLink({
      telefonoAdmin: NEGOCIO_LUMICA.telefonoAdmin,
      clienteNombre: confirmedCita.cliente_nombre,
      servicioNombre: selectedService.nombre,
      fecha: confirmedCita.fecha_local,
      hora: confirmedCita.hora_inicio_local,
      precio: confirmedCita.precio_cobrado,
    });

    return (
      <div className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <BackButton href={backHref} label={backLabel} />
          {fromClientPortal && (
            <Link href="/" className="text-xs font-semibold text-ink-muted hover:text-lumica-600">
              Ir a la portada →
            </Link>
          )}
        </div>
        <div className="rounded-3xl bg-white border border-lumica-200 shadow-soft p-6 sm:p-10 text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-lumica-50 text-lumica-500 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold px-3 py-1">
            Reserva atómica confirmada · UTC sincronizado
          </span>
          <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-bold text-ink">
            ¡Tu hora está reservada, {confirmedCita.cliente_nombre}!
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-ink-muted">
            Tu bloque quedó asegurado en tiempo real con{" "}
            <strong>{confirmedCita.profesional_nombre}</strong>.
          </p>

          <div className="mt-6 rounded-2xl bg-lumica-50/70 border border-lumica-100 p-4 sm:p-5 text-left text-xs sm:text-sm space-y-2.5">
            <div className="flex justify-between gap-4">
              <span className="text-ink-muted">Servicio</span>
              <span className="font-semibold text-ink text-right">{selectedService.nombre}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-muted">Profesional</span>
              <span className="font-semibold text-ink">{confirmedCita.profesional_nombre}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-muted">Fecha y hora (Chile)</span>
              <span className="font-semibold text-ink capitalize text-right">
                {formatFriendlyDate(confirmedCita.fecha_local)} · {confirmedCita.hora_inicio_local}{" "}
                - {confirmedCita.hora_fin_local} hrs
              </span>
            </div>
            <div className="flex justify-between gap-4 pt-2 border-t border-lumica-200/60">
              <span className="font-semibold text-ink">Total</span>
              <span className="font-serif text-xl font-bold text-lumica-500">
                {formatCLP(confirmedCita.precio_cobrado)}
              </span>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-[#E7F8EE] border border-emerald-200 p-4 text-left space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Flujo automático del Bot WhatsApp independiente (Demo)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
              <div className="rounded-xl bg-white p-3 border border-emerald-200/70">
                <p className="font-bold text-emerald-700 mb-1">1. Confirmación a clienta</p>
                <p className="text-ink-muted whitespace-pre-line line-clamp-5">
                  {buildClientConfirmationText(confirmedCita, selectedService.nombre)}
                </p>
              </div>
              <div className="rounded-xl bg-white p-3 border border-emerald-200/70">
                <p className="font-bold text-lumica-600 mb-1">2. Recordatorio mismo día</p>
                <p className="text-ink-muted whitespace-pre-line line-clamp-5">
                  {buildSameDayReminderText(confirmedCita, selectedService.nombre)}
                </p>
              </div>
              <div className="rounded-xl bg-white p-3 border border-emerald-200/70">
                <p className="font-bold text-indigo-700 mb-1">3. Aviso al Admin</p>
                <p className="text-ink-muted whitespace-pre-line line-clamp-5">
                  {buildAdminAlertText(confirmedCita, selectedService.nombre)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm px-6 py-3.5 shadow-md transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              Enviar confirmación por WhatsApp ($0)
            </a>
            <Link
              href="/admin"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-semibold text-sm px-6 py-3.5 shadow-pink transition-all"
            >
              Ver esta cita en /admin →
            </Link>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmedCita(null);
              setSelectedSlot("");
              setClienteNombre("");
              setClienteTelefono("");
            }}
            className="mt-5 text-xs font-semibold text-ink-muted hover:text-lumica-600"
          >
            Hacer otra reserva
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-16 overflow-x-clip">
      {/* Barra superior fija con botón de regreso rosado + flecha blanca */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-lumica-100 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <BackButton href={backHref} label={backLabel} />
          <div className="flex items-center gap-2.5">
            {returnToClient && (
              <Link
                href="/"
                className="hidden sm:inline-block text-xs font-semibold text-ink-muted hover:text-lumica-600"
              >
                Ir a portada
              </Link>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-lumica-50 border border-lumica-200 px-3 py-1 text-[11px] font-bold text-lumica-600">
              {progressPct}% completado
            </span>
          </div>
        </div>
      </div>

      {/* Top Soft Blush Header */}
      <div className="bg-gradient-to-b from-[#FFF1F7] via-[#FFF8FB] to-white border-b border-lumica-100/70 pt-6 pb-7 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lumica-50 border border-lumica-200 px-4 py-1 text-xs font-semibold text-lumica-600">
            {isGiftcardMode ? (
              <>
                <Gift className="w-3.5 h-3.5 text-lumica-500" />
                Canje directo de Giftcard · {NEGOCIO_LUMICA.nombre}
              </>
            ) : isClientLoggedIn && store?.clientProfile ? (
              <>
                <Sparkles className="w-3.5 h-3.5 text-lumica-500" />
                Sesión activa · {store.clientProfile.nombre}
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-lumica-500" />
                {NEGOCIO_LUMICA.nombre} · Ovalle
              </>
            )}
          </span>
          <h1 className="mt-3 font-sans text-3xl sm:text-5xl font-bold tracking-tight text-ink">
            {isGiftcardMode
              ? "Elige fecha y hora para tu Giftcard"
              : isClientLoggedIn
              ? "Reserva tu hora"
              : "Reserva tu hora sin cuenta"}
          </h1>
          <p className="mt-2.5 text-xs sm:text-base text-ink-muted max-w-lg mx-auto">
            {isGiftcardMode
              ? "Tu regalo ya está aplicado ($0). Solo escoge el día y horario que mejor te acomode, sin necesidad de cuenta."
              : isClientLoggedIn
              ? "Tus datos y cupones disponibles ya están listos para aplicarlos en 1 clic."
              : "No necesitas cuenta para reservar ni para comprar o canjear Giftcards. Solo ingresa tus datos al final."}
          </p>
          {!isClientLoggedIn && (
            <p className="mt-2 text-[11px] sm:text-xs text-ink-subtle">
              ¿Eres clienta frecuente y quieres sumar puntos o usar tus cupones?{" "}
              <Link
                href="/mi-cuenta"
                className="font-semibold text-lumica-600 hover:underline"
              >
                Iniciar sesión (opcional) →
              </Link>
            </p>
          )}
        </div>
      </div>

      {/* Barra de progreso lineal libre (sin tarjetita) que baja contigo al scrollear */}
      <div className="sticky top-[56px] z-20 bg-[#FAFAFC]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-3 sm:px-4">
          {(() => {
            const dataDone =
              clienteNombre.trim().length >= 3 &&
              clienteTelefono.replace(/\D/g, "").length === 9;

            const milestones = [
              {
                num: 1,
                title: "Servicio",
                done: Boolean(selectedService),
                active: !selectedService,
                onJump: () => {
                  if (isGiftcardMode) setShowServicePickerInGiftMode(true);
                  serviceSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                },
              },
              {
                num: 2,
                title: "Día",
                done: Boolean(selectedDate),
                active: Boolean(selectedService) && !selectedDate,
                onJump: () =>
                  daySectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
              },
              {
                num: 3,
                title: "Horario",
                done: Boolean(selectedSlot),
                active: Boolean(selectedDate) && !selectedSlot,
                onJump: () =>
                  slotSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
              },
              {
                num: 4,
                title: "Confirmación",
                done: dataDone,
                active: Boolean(selectedSlot) && !dataDone,
                onJump: () =>
                  datosSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
              },
            ];

            return (
              <KawaiiBloomProgress
                milestones={milestones}
                progressPct={progressPct}
              />
            );
          })()}
        </div>
      </div>

      {/* Main Booking Container */}
      <div className="max-w-5xl mx-auto px-3 sm:px-4 mt-3">
        {/* Main Booking Card (overflow-x-clip permite que Resumen + Confirmar bajen sticky en PC) */}
        <div className="rounded-3xl bg-white border border-gray-100 shadow-card overflow-x-clip">
          <div className="bg-booking-bar rounded-t-3xl px-5 sm:px-6 py-4 text-white flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base sm:text-lg">
                {isGiftcardMode
                  ? "Canje de Giftcard — Elige día y horario"
                  : isClientLoggedIn && store?.clientProfile
                  ? `Reserva para ${store.clientProfile.nombre}`
                  : "Reserva tu hora sin cuenta"}
              </h2>
              <p className="text-xs text-white/90">
                {isGiftcardMode
                  ? "Servicio incluido en tu regalo · Selecciona fecha y bloque libre"
                  : "Elige servicio, especialista, día y bloque disponible"}
              </p>
            </div>
            {isGiftcardMode && activeGiftcard && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-xs px-3 py-1 text-xs font-bold font-mono">
                <Gift className="w-3.5 h-3.5" />
                {activeGiftcard.codigo}
              </span>
            )}
          </div>

          <div className="p-4 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-7 items-start">
            {/* LEFT COLUMN */}
            <div className="md:col-span-7 space-y-7">
              {/* Banner compacto en Modo Giftcard (salta directo a fecha y hora, con opción de cambiar servicio si desea) */}
              {isGiftcardMode && activeGiftcard && !showServicePickerInGiftMode ? (
                <div
                  ref={serviceSectionRef}
                  className="rounded-2xl bg-gradient-to-r from-[#FFF1F7] to-white border border-lumica-300 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-lumica-500 text-white flex items-center justify-center shrink-0 shadow-pink">
                      <Gift className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-lumica-600">
                        Giftcard aplicada · {activeGiftcard.codigo}
                      </p>
                      <p className="text-sm font-bold text-ink truncate">
                        {selectedService?.nombre ?? activeGiftcard.servicio_nombre}
                      </p>
                      <p className="text-xs text-emerald-700 font-semibold">
                        Servicio cubierto ({formatCLP(activeGiftcard.monto)} → $0) · Ahora elige tu fecha y hora abajo
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowServicePickerInGiftMode(true)}
                    className="rounded-xl border border-lumica-200 bg-white hover:bg-lumica-50 text-lumica-600 text-xs font-semibold px-3 py-1.5 shrink-0"
                  >
                    Cambiar servicio
                  </button>
                </div>
              ) : (
                /* 1. Servicio */
                <div ref={serviceSectionRef}>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm font-bold text-ink">1. Elige tu servicio</h3>
                    <span className="text-[11px] text-ink-subtle">
                      {filteredServices.length} opciones
                    </span>
                  </div>

                <div className="flex items-center gap-2 mb-4 flex-wrap">
                  {(["Todos", "Pestañas", "Cejas", "Uñas", "Combos"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setFilter(tab);
                        setMobileSrvPage(0);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                        filter === tab
                          ? "bg-lumica-500 border-lumica-500 text-white shadow-sm"
                          : "bg-white border-lumica-300 text-lumica-600 hover:bg-lumica-50"
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* MOBILE: Lista paginada con flechas izquierda/derecha sin deslizar */}
                <div className="sm:hidden space-y-3">
                  {totalMobileSrvPages > 1 && (
                    <div className="flex items-center justify-between rounded-xl bg-lumica-50/70 border border-lumica-200 px-3 py-2">
                      <button
                        type="button"
                        disabled={safeMobileSrvPage === 0}
                        onClick={() => setMobileSrvPage((p) => Math.max(0, p - 1))}
                        aria-label="Página anterior de servicios"
                        className="w-8 h-8 rounded-full bg-lumica-500 disabled:bg-gray-200 text-white disabled:text-gray-400 flex items-center justify-center"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-xs font-bold text-ink">
                        Servicios {safeMobileSrvPage + 1} de {totalMobileSrvPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeMobileSrvPage >= totalMobileSrvPages - 1}
                        onClick={() =>
                          setMobileSrvPage((p) => Math.min(totalMobileSrvPages - 1, p + 1))
                        }
                        aria-label="Siguiente página de servicios"
                        className="w-8 h-8 rounded-full bg-lumica-500 disabled:bg-gray-200 text-white disabled:text-gray-400 flex items-center justify-center"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2.5">
                    {mobileServicesSlice.map((s) => {
                      const active = selectedServiceId === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleSelectService(s.id)}
                          className={`rounded-xl px-4 py-3 text-left flex items-center justify-between gap-3 transition-all border ${
                            active
                              ? "bg-lumica-500 border-lumica-500 text-white shadow-pink"
                              : "bg-white border-lumica-300/90 text-ink hover:bg-lumica-50"
                          }`}
                        >
                          <div className="min-w-0">
                            <span
                              className={`block text-xs font-bold leading-snug ${
                                active ? "text-white" : "text-ink"
                              }`}
                            >
                              {s.nombre}
                            </span>
                            <span
                              className={`block mt-0.5 text-[11px] ${
                                active ? "text-white/90" : "text-ink-subtle"
                              }`}
                            >
                              {s.duracion_min} min
                            </span>
                          </div>
                          <span
                            className={`font-serif font-bold text-sm shrink-0 ${
                              active ? "text-white" : "text-lumica-600"
                            }`}
                          >
                            {formatCLP(s.precio)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* DESKTOP/TABLET: 3-column selectable buttons */}
                <div className="hidden sm:grid sm:grid-cols-3 gap-2.5">
                  {filteredServices.map((s) => {
                    const active = selectedServiceId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectService(s.id)}
                        className={`rounded-xl px-3 py-3 text-center text-xs font-semibold leading-snug transition-all border ${
                          active
                            ? "bg-lumica-500 border-lumica-500 text-white shadow-pink"
                            : "bg-white border-lumica-300/90 text-lumica-600 hover:bg-lumica-50"
                        }`}
                      >
                        <span className="block">{s.nombre}</span>
                        <span
                          className={`block mt-1 text-[10px] font-medium ${
                            active ? "text-white/90" : "text-ink-subtle"
                          }`}
                        >
                          {s.duracion_min} min · {formatCLP(s.precio)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              )}

              {/* 2. Profesional (soporta múltiples trabajadores/ayudantes creados en /admin) */}
              {selectedService && (
                <div className="pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-lumica-500" />
                      2. Elige profesional
                    </h3>
                    <span className="text-[11px] text-ink-subtle">
                      {activeProfesionales.length}{" "}
                      {activeProfesionales.length === 1 ? "especialista" : "disponibles"}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {activeProfesionales.map((prof) => {
                      const active = selectedProf?.id === prof.id;
                      return (
                        <button
                          key={prof.id}
                          type="button"
                          onClick={() => handleSelectProf(prof.id)}
                          className={`rounded-xl px-5 py-3 text-left transition-all border ${
                            active
                              ? "bg-lumica-500 border-lumica-500 text-white shadow-pink"
                              : "bg-white border-lumica-300 text-ink hover:bg-lumica-50"
                          }`}
                        >
                          <span className="block text-xs sm:text-sm font-bold">{prof.nombre}</span>
                          <span
                            className={`block text-[10px] mt-0.5 ${
                              active ? "text-white/90" : "text-ink-muted"
                            }`}
                          >
                            {prof.rol}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. Disponibilidad de la semana con accesibilidad < y > sin deslizar */}
              {selectedService && (
                <div ref={daySectionRef} className="pt-3 border-t border-gray-100 scroll-mt-44">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-lumica-500" />
                      3. Disponibilidad de la semana
                    </h3>
                    <span className="rounded-full bg-sky-100 text-sky-700 text-[10px] font-bold px-3 py-0.5 uppercase tracking-wider">
                      {selectedProf?.nombreCorto ?? "LUCÍA"}
                    </span>
                  </div>

                  {/* MOBILE: 3 días grandes por vista con flechas rosadas accesibles < y > */}
                  <div className="sm:hidden flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleMobileDaysPrev}
                      className="w-9 h-9 rounded-full bg-lumica-500 hover:bg-lumica-600 text-white flex items-center justify-center shrink-0 shadow-pink"
                      aria-label="Ver días anteriores"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    <div className="flex-1 grid grid-cols-3 gap-2">
                      {mobileWeekDays.map((day) => {
                        const available = day.slotsDisponibles.length > 0;
                        const active = selectedDate === day.fecha;
                        return (
                          <div key={day.fecha} className="relative">
                            {!available && (
                              <button
                                type="button"
                                onClick={() => {
                                  setWaitlistDate(day.fecha);
                                  setWaitlistSuccess(false);
                                }}
                                aria-label="Avisarme si se libera hora"
                                className="absolute -top-1.5 -right-1.5 z-10 w-6 h-6 rounded-full bg-amber-400 text-white flex items-center justify-center shadow-sm"
                              >
                                <Bell className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={!available}
                              onClick={() => {
                                setSelectedDate(day.fecha);
                                setSelectedSlot("");
                              }}
                              className={`w-full rounded-2xl p-2.5 text-center border transition-all ${
                                active
                                  ? "bg-lumica-500 border-lumica-500 text-white shadow-pink"
                                  : available
                                  ? "bg-white border-gray-200 hover:border-lumica-400 text-ink"
                                  : "bg-gray-50 border-gray-100 text-ink-subtle cursor-not-allowed"
                              }`}
                            >
                              <p
                                className={`text-[11px] font-medium ${
                                  active ? "text-white/90" : "text-ink-subtle"
                                }`}
                              >
                                {day.etiquetaDia}
                              </p>
                              <p className="text-lg font-bold leading-tight mt-0.5">
                                {day.numeroDia}
                              </p>
                              <p
                                className={`text-[10px] ${
                                  active ? "text-white/80" : "text-ink-subtle"
                                }`}
                              >
                                {day.etiquetaMes}
                              </p>
                              <p
                                className={`mt-1 text-[10px] font-bold leading-tight ${
                                  active
                                    ? "text-white"
                                    : available
                                    ? "text-ink"
                                    : "text-gray-400 font-normal"
                                }`}
                              >
                                {day.horasDisponiblesResumen}
                              </p>
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={handleMobileDaysNext}
                      className="w-9 h-9 rounded-full bg-lumica-500 hover:bg-lumica-600 text-white flex items-center justify-center shrink-0 shadow-pink"
                      aria-label="Ver siguientes días"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  {/* DESKTOP/TABLET: 6 días con flechas < y > */}
                  <div className="hidden sm:flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setWeekStart((w) => addDays(w, -7));
                        setSelectedDate("");
                        setSelectedSlot("");
                      }}
                      className="w-9 h-9 rounded-full bg-lumica-50 hover:bg-lumica-500 text-lumica-600 hover:text-white border border-lumica-200 flex items-center justify-center shrink-0 transition-colors"
                      aria-label="Semana anterior"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <div className="flex-1 grid grid-cols-6 gap-2">
                      {weekDays.map((day) => {
                        const available = day.slotsDisponibles.length > 0;
                        const active = selectedDate === day.fecha;
                        return (
                          <div key={day.fecha} className="relative">
                            {!available && (
                              <button
                                type="button"
                                onClick={() => {
                                  setWaitlistDate(day.fecha);
                                  setWaitlistSuccess(false);
                                }}
                                title="Avisarme si se libera una hora"
                                className="absolute -top-1.5 -right-1.5 z-10 w-6 h-6 rounded-full bg-amber-400 hover:bg-amber-500 text-white flex items-center justify-center shadow-sm"
                              >
                                <Bell className="w-3 h-3" />
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={!available}
                              onClick={() => {
                                setSelectedDate(day.fecha);
                                setSelectedSlot("");
                              }}
                              className={`w-full rounded-2xl p-2.5 text-center border transition-all ${
                                active
                                  ? "bg-lumica-500 border-lumica-500 text-white shadow-pink"
                                  : available
                                  ? "bg-white border-gray-200 hover:border-lumica-400 text-ink"
                                  : "bg-gray-50 border-gray-100 text-ink-subtle cursor-not-allowed"
                              }`}
                            >
                              <p
                                className={`text-[11px] font-medium ${
                                  active ? "text-white/90" : "text-ink-subtle"
                                }`}
                              >
                                {day.etiquetaDia}
                              </p>
                              <p className="text-lg font-bold leading-tight mt-0.5">
                                {day.numeroDia}
                              </p>
                              <p
                                className={`text-[10px] ${
                                  active ? "text-white/80" : "text-ink-subtle"
                                }`}
                              >
                                {day.etiquetaMes}
                              </p>
                              <p
                                className={`mt-1.5 text-[10px] font-bold leading-tight ${
                                  active
                                    ? "text-white"
                                    : available
                                    ? "text-ink"
                                    : "text-gray-400 font-normal"
                                }`}
                              >
                                {day.horasDisponiblesResumen}
                              </p>
                              {day.esHoy && (
                                <span
                                  className={`block mt-1 text-[9px] font-semibold ${
                                    active ? "text-white" : "text-lumica-500"
                                  }`}
                                >
                                  Hoy
                                </span>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setWeekStart((w) => addDays(w, 7));
                        setSelectedDate("");
                        setSelectedSlot("");
                      }}
                      className="w-9 h-9 rounded-full bg-lumica-50 hover:bg-lumica-500 text-lumica-600 hover:text-white border border-lumica-200 flex items-center justify-center shrink-0 transition-colors"
                      aria-label="Semana siguiente"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="mt-2.5 text-[11px] text-ink-subtle">{weekLabel}</p>

                  {waitlistDate && (
                    <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-amber-900">
                        {waitlistSuccess
                          ? `¡Listo! Te avisaremos por WhatsApp si se libera una hora el ${formatFriendlyDate(
                              waitlistDate
                            )}.`
                          : `¿Quieres entrar en lista de espera para el ${formatFriendlyDate(
                              waitlistDate
                            )}?`}
                      </span>
                      {!waitlistSuccess && (
                        <button
                          type="button"
                          onClick={() => setWaitlistSuccess(true)}
                          className="rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold px-3 py-1.5 shrink-0"
                        >
                          Activar alerta
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 4. Bloques horarios disponibles */}
              {activeDayObj && activeDayObj.slotsDisponibles.length > 0 && (
                <div ref={slotSectionRef} className="pt-3 border-t border-gray-100 scroll-mt-44">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-lumica-500" />
                      4. Bloques disponibles ({selectedService?.duracion_min} min)
                    </h3>
                    <span className="text-[11px] text-ink-subtle capitalize">
                      {formatFriendlyDate(activeDayObj.fecha)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {activeDayObj.slotsDisponibles.map((slot) => {
                      const active = selectedSlot === slot.horaInicio;
                      return (
                        <button
                          key={slot.horaInicio}
                          type="button"
                          onClick={() => {
                            setSelectedSlot(slot.horaInicio);
                            setErrorMsg(null);
                          }}
                          className={`rounded-xl py-2.5 px-2 text-xs font-semibold border transition-all ${
                            active
                              ? "bg-lumica-500 border-lumica-500 text-white shadow-pink"
                              : "bg-white border-gray-200 hover:border-lumica-400 text-ink"
                          }`}
                        >
                          {slot.horaInicio}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 5. Datos de la clienta (campos se iluminan en verde al completarse) */}
              {selectedSlot && (() => {
                const nameValid = clienteNombre.trim().length >= 3;
                const emailValid =
                  clienteCorreo.trim().length > 0 &&
                  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clienteCorreo.trim());
                return (
                  <div ref={datosSectionRef} className="pt-4 border-t border-gray-100 space-y-4 scroll-mt-44">
                    <h3 className="text-sm font-bold text-ink">Tus datos para confirmar</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Tu nombre completo *
                        </label>
                        <div
                          className={`flex items-center rounded-xl border overflow-hidden transition-all ${
                            nameValid
                              ? "border-emerald-500 ring-2 ring-emerald-100 bg-emerald-50/20"
                              : "border-gray-200 focus-within:border-lumica-400 focus-within:ring-2 focus-within:ring-lumica-100 bg-white"
                          }`}
                        >
                          <input
                            type="text"
                            value={clienteNombre}
                            onChange={(e) => setClienteNombre(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleConfirm();
                              }
                            }}
                            placeholder="Ej: Valentina Rojas"
                            className="flex-1 min-w-0 px-3.5 py-2.5 text-sm outline-none bg-transparent"
                          />
                          {nameValid && (
                            <span className="pr-3 text-emerald-600 shrink-0">
                              <CheckCircle2 className="w-4 h-4" />
                            </span>
                          )}
                        </div>
                      </div>

                      <ChileanPhoneInput
                        value={clienteTelefono}
                        onChange={setClienteTelefono}
                        label="WhatsApp"
                        required={true}
                        placeholder="Ej: 9 8765 4321"
                        onEnter={handleConfirm}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Correo (opcional)
                        </label>
                        <div
                          className={`flex items-center rounded-xl border overflow-hidden transition-all ${
                            emailValid
                              ? "border-emerald-500 ring-2 ring-emerald-100 bg-emerald-50/20"
                              : "border-gray-200 focus-within:border-lumica-400 focus-within:ring-2 focus-within:ring-lumica-100 bg-white"
                          }`}
                        >
                          <input
                            type="email"
                            value={clienteCorreo}
                            onChange={(e) => setClienteCorreo(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleConfirm();
                              }
                            }}
                            placeholder="Ej: valentina@correo.cl"
                            className="flex-1 min-w-0 px-3.5 py-2.5 text-sm outline-none bg-transparent"
                          />
                          {emailValid && (
                            <span className="pr-3 text-emerald-600 shrink-0">
                              <CheckCircle2 className="w-4 h-4" />
                            </span>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Nota opcional
                        </label>
                        <input
                          type="text"
                          value={notas}
                          onChange={(e) => setNotas(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleConfirm();
                            }
                          }}
                          placeholder="Ej: Tengo retiro de esmalte anterior"
                          className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 focus:ring-2 focus:ring-lumica-100 outline-none px-3.5 py-2.5 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              <p className="flex items-center gap-1.5 text-xs text-ink-subtle pt-1">
                <Info className="w-4 h-4 text-lumica-500 shrink-0" />
                Sigue los pasos para completar tu reserva
              </p>
            </div>

            {/* RIGHT COLUMN: Sticky Resumen + Código + Confirmar Reserva (baja contigo al scrollear en PC) */}
            <aside className="md:col-span-5 md:sticky md:top-44 self-start space-y-4">
              <div className="rounded-2xl border border-lumica-300/90 bg-white p-5">
                <p className="text-xs font-bold text-lumica-500 flex items-center gap-1.5 mb-3">
                  <span>⚡</span> Resumen
                </p>

                <dl className="divide-y divide-gray-100 text-xs sm:text-sm">
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-ink-muted">👩🏻 Nombre:</dt>
                    <dd className="font-semibold text-ink text-right">
                      {clienteNombre.trim() || "—"}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-ink-muted">💅 Servicio:</dt>
                    <dd className="font-semibold text-ink text-right">
                      {selectedService ? selectedService.nombre : "—"}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-ink-muted">👩🏻‍🎨 Profesional:</dt>
                    <dd className="font-semibold text-ink text-right">
                      {selectedService && selectedProf ? selectedProf.nombre : "—"}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-ink-muted">📅 Fecha:</dt>
                    <dd className="font-semibold text-ink text-right capitalize">
                      {selectedDate ? formatFriendlyDate(selectedDate) : "—"}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-ink-muted">⏰ Hora:</dt>
                    <dd className="font-semibold text-ink text-right">
                      {selectedSlot ? `${selectedSlot} hrs` : "—"}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-ink-muted">💵 Precio:</dt>
                    <dd className="font-bold text-ink text-right">
                      {selectedService ? (
                        <span className="flex flex-col items-end">
                          {appliedPromo && (
                            <span className="text-[11px] line-through text-ink-subtle font-normal">
                              {formatCLP(selectedService.precio)}
                            </span>
                          )}
                          <span className="text-base text-lumica-600">{formatCLP(finalPrice)}</span>
                        </span>
                      ) : (
                        "$—"
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Sección de Beneficios: Giftcard bloqueada (si vino de canje) O Cupones (NUNCA Giftcards aquí) */}
              {appliedPromo?.isGiftcard ? (
                <div className="rounded-2xl bg-gradient-to-r from-[#FFF1F7] to-emerald-50/60 border border-lumica-200 p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-lumica-700">
                      <Gift className="w-4 h-4 text-lumica-500" />
                      Giftcard aplicada
                    </span>
                    <code className="font-mono text-[11px] font-bold bg-white border border-lumica-200 text-lumica-600 px-2 py-0.5 rounded-lg">
                      {appliedPromo.code}
                    </code>
                  </div>
                  <p className="text-[11px] text-emerald-800 font-medium">
                    {appliedPromo.label} · Se invalidará automáticamente al confirmar tu reserva.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Si la clienta inició sesión, muestra sus cupones disponibles para aplicar en 1 clic */}
                  {isClientLoggedIn && (
                    <div className="rounded-2xl bg-lumica-50/60 border border-lumica-200/80 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                          <Ticket className="w-3.5 h-3.5 text-lumica-500" />
                          Tus cupones disponibles ({availableClientCoupons.length})
                        </span>
                        {appliedPromo && (
                          <button
                            type="button"
                            onClick={handleRemovePromo}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                          >
                            <X className="w-3 h-3" /> Quitar
                          </button>
                        )}
                      </div>

                      {availableClientCoupons.length === 0 ? (
                        <p className="text-[11px] text-ink-muted">
                          No tienes cupones activos en tu cuenta ahora. Si tienes un código, agrégalo abajo.
                        </p>
                      ) : (
                        <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                          {availableClientCoupons.map((cp) => {
                            const isApplied =
                              appliedPromo?.code.toUpperCase() === cp.codigo.toUpperCase() ||
                              pendingCouponCode?.toUpperCase() === cp.codigo.toUpperCase();
                            return (
                              <button
                                key={cp.codigo}
                                type="button"
                                onClick={() => handleToggleClientCoupon(cp.codigo)}
                                className={`w-full text-left rounded-xl px-3 py-2 border transition-all flex items-center justify-between gap-2 ${
                                  isApplied
                                    ? "bg-lumica-500 border-lumica-500 text-white shadow-sm"
                                    : "bg-white border-lumica-200 hover:border-lumica-400 text-ink"
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                        isApplied
                                          ? "bg-white/25 text-white"
                                          : "bg-lumica-100 text-lumica-700"
                                      }`}
                                    >
                                      {cp.etiqueta}
                                    </span>
                                    <span className="font-mono text-[11px] font-bold truncate">
                                      {cp.codigo}
                                    </span>
                                  </div>
                                  <p
                                    className={`text-[11px] truncate mt-0.5 ${
                                      isApplied ? "text-white/90" : "text-ink-muted"
                                    }`}
                                  >
                                    {cp.titulo}
                                    {cp.validoHasta
                                      ? ` · Hasta ${formatChileanDate(cp.validoHasta)}`
                                      : ""}
                                  </p>
                                </div>
                                <span
                                  className={`text-[11px] font-bold shrink-0 ${
                                    isApplied ? "text-white" : "text-lumica-600"
                                  }`}
                                >
                                  {isApplied ? "Aplicado ✓" : "Usar"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Caja manual para agregar o canjear un código de cupón (SIN Giftcards) */}
                  <div>
                    <label className="block text-[11px] font-semibold text-ink-muted mb-1.5">
                      {isClientLoggedIn ? "¿Tienes otro código de cupón?" : "Agregar código de cupón"}
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => {
                            setPromoInput(e.target.value.toUpperCase());
                            setGiftcardRedirectHint(false);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleApplyPromo();
                            }
                          }}
                          placeholder="Código de cupón (ej: LUMICA10)"
                          className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none pl-8 pr-3 py-2.5 text-xs sm:text-sm font-mono uppercase"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleApplyPromo()}
                        className="rounded-xl border border-lumica-300 bg-lumica-50 hover:bg-lumica-500 text-lumica-700 hover:text-white font-semibold text-xs sm:text-sm px-4 py-2.5 transition-colors shrink-0"
                      >
                        Aplicar
                      </button>
                    </div>

                    {appliedPromo && !isClientLoggedIn && (
                      <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-[11px] text-emerald-800">
                        <span className="font-semibold truncate">
                          Cupón {appliedPromo.code} aplicado ({appliedPromo.label})
                        </span>
                        <button
                          type="button"
                          onClick={handleRemovePromo}
                          className="text-rose-600 font-bold hover:underline shrink-0"
                        >
                          Quitar
                        </button>
                      </div>
                    )}

                    {promoMsg && (
                      <p
                        className={`mt-1.5 text-[11px] font-medium ${
                          giftcardRedirectHint ? "text-amber-700" : "text-lumica-600"
                        }`}
                      >
                        {promoMsg}
                      </p>
                    )}

                    {giftcardRedirectHint ? (
                      <Link
                        href={isClientLoggedIn ? "/mi-cuenta" : "/giftcards#canjear-giftcard"}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-3.5 py-2 shadow-pink transition-all"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        Ir a canjear mi Giftcard →
                      </Link>
                    ) : !promoMsg && !isClientLoggedIn ? (
                      <p className="mt-1.5 text-[11px] text-ink-subtle flex flex-wrap items-center justify-between gap-1">
                        <span>
                          Demo cupón: <code className="font-mono text-lumica-600">LUMICA10</code>
                        </span>
                        <Link
                          href="/giftcards#canjear-giftcard"
                          className="text-lumica-600 font-semibold hover:underline"
                        >
                          ¿Tienes Giftcard? Canjéala aquí →
                        </Link>
                      </p>
                    ) : null}
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleConfirm}
                disabled={!selectedService || !selectedDate || !selectedSlot}
                className={`w-full rounded-xl py-3.5 px-5 text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                  selectedService && selectedDate && selectedSlot
                    ? "bg-lumica-500 hover:bg-lumica-600 text-white shadow-pink cursor-pointer"
                    : "bg-lumica-300/70 text-white/90 cursor-not-allowed"
                }`}
              >
                <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-emerald-400 text-white text-[10px]">
                  ✓
                </span>
                Confirmar Reserva
              </button>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
