"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  MessageCircle,
  Sparkles,
  Tag,
  UserCheck,
} from "lucide-react";
import { BackButton } from "./BackButton";
import { ChileanPhoneInput } from "./ChileanPhoneInput";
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
  formatFriendlyDate,
  getMondayOfWeek,
  getWeekAvailability,
} from "@/lib/booking-engine";
import {
  DemoStoreState,
  createAtomicBooking,
  evaluatePromoCode,
  loadDemoState,
} from "@/lib/demo-store";

const MOBILE_SRV_PER_PAGE = 6;

export function BookingWizard() {
  const searchParams = useSearchParams();
  const initialServiceId = searchParams.get("servicio");
  const initialProfId = searchParams.get("profesional");
  const initialPromo = searchParams.get("promo");
  const fromClientPortal = searchParams.get("from") === "mi-cuenta";
  const backHref = fromClientPortal ? "/mi-cuenta" : "/";
  const backLabel = fromClientPortal ? "Volver a Mi Cuenta" : "Volver al inicio";

  const [store, setStore] = useState<DemoStoreState | null>(null);
  const [filter, setFilter] = useState<"Todos" | ServiceCategory>("Todos");
  const [mobileSrvPage, setMobileSrvPage] = useState(0);
  const [mobileDayOffset, setMobileDayOffset] = useState(0); // 0 = lun-mié, 3 = jue-sáb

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

  const [promoInput, setPromoInput] = useState(initialPromo ?? "");
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discount: number;
    label: string;
  } | null>(null);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);

  const [waitlistDate, setWaitlistDate] = useState<string | null>(null);
  const [waitlistSuccess, setWaitlistSuccess] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedCita, setConfirmedCita] = useState<Cita | null>(null);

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

  // Auto-aplica el cupón o Giftcard cuando viene preseleccionado desde /mi-cuenta
  useEffect(() => {
    if (!store || !selectedService || !initialPromo || appliedPromo) return;
    const res = evaluatePromoCode(store, initialPromo, selectedService.precio);
    if (res.valid) {
      setAppliedPromo({ code: res.code, discount: res.discount, label: res.label });
      setPromoMsg(`¡Aplicado! ${res.label}`);
    } else {
      setPromoMsg(res.error);
    }
  }, [store, selectedService, initialPromo, appliedPromo]);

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

  const currentStep = useMemo(() => {
    if (confirmedCita) return 4;
    if (selectedSlot) return 4;
    if (selectedDate) return 3;
    if (selectedService) return 2;
    return 1;
  }, [selectedService, selectedDate, selectedSlot, confirmedCita]);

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

  function handleApplyPromo() {
    if (!selectedService || !store) {
      setPromoMsg("Primero elige un servicio para aplicar el código.");
      return;
    }
    const res = evaluatePromoCode(store, promoInput, selectedService.precio);
    if (!res.valid) {
      setAppliedPromo(null);
      setPromoMsg(res.error);
      return;
    }
    setAppliedPromo({ code: res.code, discount: res.discount, label: res.label });
    setPromoMsg(`¡Código ${res.code} aplicado! (${res.label})`);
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
            {fromClientPortal && (
              <Link
                href="/"
                className="hidden sm:inline-block text-xs font-semibold text-ink-muted hover:text-lumica-600"
              >
                Portada
              </Link>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-lumica-50 border border-lumica-200 px-3 py-1 text-[11px] font-bold text-lumica-600">
              {progressPct}% completado
            </span>
          </div>
        </div>
      </div>

      {/* Top Soft Blush Header */}
      <div className="bg-gradient-to-b from-[#FFF1F7] via-[#FFF8FB] to-white border-b border-lumica-100/70 pt-6 pb-8 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lumica-50 border border-lumica-200 px-4 py-1 text-xs font-semibold text-lumica-600">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            {NEGOCIO_LUMICA.nombreConEmoji}
          </span>
          <h1 className="mt-3 font-sans text-3xl sm:text-5xl font-bold tracking-tight text-ink">
            Reserva tu hora
          </h1>
          <p className="mt-2.5 text-xs sm:text-base text-ink-muted max-w-md mx-auto">
            Sin cuenta, sin complicaciones. Completa los pasos y asegura tu cita.
          </p>
        </div>
      </div>

      {/* Stepper & Progress Bar */}
      <div className="max-w-5xl mx-auto px-3 sm:px-4 mt-5">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-medium text-ink-muted">Progreso</span>
          <span className="font-semibold text-lumica-500">{progressPct}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-gray-200 overflow-hidden">
          <div
            className="h-full bg-lumica-500 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-4 rounded-2xl bg-white border border-gray-100 shadow-xs px-2 sm:px-4 py-3.5 grid grid-cols-4 gap-1 sm:gap-2">
          {[
            { num: 1, label: "Servicio" },
            { num: 2, label: "Día" },
            { num: 3, label: "Hora" },
            { num: 4, label: "Confirmar" },
          ].map((st) => {
            const done = currentStep > st.num;
            const active = currentStep === st.num;
            return (
              <div key={st.num} className="flex flex-col items-center text-center">
                <div
                  className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center transition-all ${
                    active || done
                      ? "bg-lumica-500 text-white shadow-sm"
                      : "bg-gray-200 text-ink-subtle"
                  }`}
                >
                  {done ? <Check className="w-4 h-4" /> : st.num}
                </div>
                <span
                  className={`mt-1.5 text-[11px] sm:text-xs font-medium leading-tight ${
                    active || done ? "text-ink font-semibold" : "text-ink-subtle"
                  }`}
                >
                  {st.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Main Booking Card (overflow-x-clip permite que Resumen + Confirmar bajen sticky en PC) */}
        <div className="mt-5 rounded-3xl bg-white border border-gray-100 shadow-card overflow-x-clip">
          <div className="bg-booking-bar rounded-t-3xl px-5 sm:px-6 py-4 text-white">
            <h2 className="font-bold text-base sm:text-lg">Reserva tu hora</h2>
            <p className="text-xs text-white/90">Elige servicio, especialista, día y bloque</p>
          </div>

          <div className="p-4 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-7 items-start">
            {/* LEFT COLUMN */}
            <div className="md:col-span-7 space-y-7">
              {/* 1. Servicio */}
              <div>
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
                <div className="pt-3 border-t border-gray-100">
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
                <div className="pt-3 border-t border-gray-100">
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
                  <div className="pt-4 border-t border-gray-100 space-y-4">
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
            <aside className="md:col-span-5 md:sticky md:top-24 self-start space-y-4">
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

              <div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Código promocional o giftcard"
                      className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none pl-8 pr-3 py-2.5 text-xs sm:text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="rounded-xl border border-indigo-200 hover:bg-indigo-50 text-indigo-700 font-semibold text-xs sm:text-sm px-4 py-2.5 transition-colors"
                  >
                    Aplicar
                  </button>
                </div>
                {promoMsg ? (
                  <p className="mt-1.5 text-[11px] font-medium text-lumica-600">{promoMsg}</p>
                ) : (
                  <p className="mt-1.5 text-[11px] text-ink-subtle">
                    Demo: prueba <code className="font-mono text-lumica-600">LUMICA10</code> o{" "}
                    <code className="font-mono text-lumica-600">GC-DEMO-2026</code>
                  </p>
                )}
              </div>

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
