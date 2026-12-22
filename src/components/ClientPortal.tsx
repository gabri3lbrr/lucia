"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  Cake,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileDown,
  FileText,
  Gift,
  HelpCircle,
  Instagram,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  Shield,
  Sparkles,
  Tag,
  User,
  Users,
  XCircle,
} from "lucide-react";
import { BackButton } from "./BackButton";
import { LumicaCrest } from "./LumicaCrest";
import { openPrintableGiftcardPdf } from "@/lib/giftcard-pdf";
import {
  FAQS_LUMICA,
  NEGOCIO_LUMICA,
  SERVICIOS_LUMICA,
  formatCLP,
} from "@/lib/data";
import { formatChileanDate, formatFriendlyDate } from "@/lib/booking-engine";
import {
  DemoStoreState,
  PremioPuntos,
  attachGiftcardToClientAccount,
  claimCouponCodeForClient,
  getCouponDaysLeft,
  isCouponAvailable,
  loadDemoState,
  redeemGiftcardCode,
  redeemPointsReward,
  updateCitaStatus,
  updateClientProfile,
} from "@/lib/demo-store";

type ClientTab =
  | "reservas"
  | "beneficios"
  | "profesionales"
  | "datos"
  | "ayuda"
  | "politicas"
  | "contacto";

const REWARDS_CATALOG = [
  {
    id: "rw-1",
    titulo: "$3.000 de descuento en cualquier servicio",
    descuentoClp: 3000,
    costoPuntos: 150,
    badge: "Popular",
  },
  {
    id: "rw-2",
    titulo: "Diseño de cejas GRATIS ($10.000 dcto.)",
    descuentoClp: 10000,
    costoPuntos: 300,
    badge: "Favorito",
  },
  {
    id: "rw-3",
    titulo: "$15.000 de descuento en Lifting Coreano o Combos",
    descuentoClp: 15000,
    costoPuntos: 500,
    badge: "VIP",
  },
];

export function ClientPortal() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState("clienta@lumicabeauty.cl");
  const [loginPassword, setLoginPassword] = useState("demo123");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [store, setStore] = useState<DemoStoreState | null>(null);
  const [activeTab, setActiveTab] = useState<ClientTab>("reservas");
  const [beneficiosSubTab, setBeneficiosSubTab] = useState<"cupones_gc" | "puntos">("cupones_gc");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Help search & Canje unificado (Cupón o Giftcard)
  const [helpQuery, setHelpQuery] = useState("");
  const [claimCode, setClaimCode] = useState("");
  const [claimFeedback, setClaimFeedback] = useState<{
    ok: boolean;
    text: string;
    readyGiftcard?: { codigo: string; servicioId?: string | null; servicioNombre: string };
  } | null>(null);

  // Profile form state + cambio de contraseña censurado
  const [profNombre, setProfNombre] = useState("");
  const [profTelefono, setProfTelefono] = useState("");
  const [profCorreo, setProfCorreo] = useState("");
  const [profCumple, setProfCumple] = useState("");
  const [prefRecMismoDia, setPrefRecMismoDia] = useState(true);
  const [prefOfertas, setPrefOfertas] = useState(true);
  const [clientPwdDemo, setClientPwdDemo] = useState("demo123");
  const [showClientPwdForm, setShowClientPwdForm] = useState(false);
  const [cPwdActual, setCPwdActual] = useState("");
  const [cPwdNueva, setCPwdNueva] = useState("");
  const [cPwdConfirm, setCPwdConfirm] = useState("");
  const [cPwdError, setCPwdError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.sessionStorage.getItem("lumica_client_active") === "1") {
        setLoggedIn(true);
      }
    }
    const sync = () => {
      const s = loadDemoState();
      setStore(s);
      setProfNombre(s.clientProfile.nombre);
      setProfTelefono(s.clientProfile.telefono);
      setProfCorreo(s.clientProfile.correo);
      setProfCumple(s.clientProfile.cumpleanos);
      setPrefRecMismoDia(s.clientProfile.recibirRecordatorioMismoDia);
      setPrefOfertas(s.clientProfile.recibirOfertasWhatsApp);
    };
    sync();
    window.addEventListener("lumica-store-updated", sync);
    return () => window.removeEventListener("lumica-store-updated", sync);
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  function selectTab(tab: ClientTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const clientCitas = useMemo(() => {
    if (!store) return [];
    const firstWord = store.clientProfile.nombre.split(" ")[0].toLowerCase();
    return store.citas
      .filter(
        (c) =>
          c.cliente_correo?.toLowerCase() === store.clientProfile.correo.toLowerCase() ||
          c.cliente_nombre.toLowerCase().includes(firstWord)
      )
      .sort((a, b) =>
        `${b.fecha_local} ${b.hora_inicio_local}`.localeCompare(
          `${a.fecha_local} ${a.hora_inicio_local}`
        )
      );
  }, [store]);

  const activeServicios = useMemo(
    () => (store?.servicios ?? SERVICIOS_LUMICA).filter((s) => s.activo),
    [store]
  );

  const activeProfesionales = useMemo(
    () => (store?.profesionales ?? []).filter((p) => p.activo),
    [store]
  );

  const clientOfertas = useMemo(() => {
    const emailLower = store?.clientProfile.correo.toLowerCase() ?? "";
    const nombreLower = store?.clientProfile.nombre.toLowerCase() ?? "";
    return (store?.cuponesAdmin ?? []).filter(
      (c) =>
        isCouponAvailable(c) &&
        (c.asignadoA === "todas" ||
          c.asignadoA.toLowerCase() === emailLower ||
          nombreLower.includes(c.asignadoA.toLowerCase()))
    );
  }, [store]);

  const filteredFaqs = useMemo(() => {
    const source = store?.siteContent.faqs ?? FAQS_LUMICA;
    if (!helpQuery.trim()) return source;
    const q = helpQuery.toLowerCase();
    return source.filter(
      (f) => f.pregunta.toLowerCase().includes(q) || f.respuesta.toLowerCase().includes(q)
    );
  }, [helpQuery, store]);

  const activePremios: PremioPuntos[] = useMemo(
    () => (store?.premiosPuntos ?? []).filter((r) => r.activo),
    [store]
  );

  const clientGiftcards = useMemo(() => {
    if (!store) return [];
    const emailLower = store.clientProfile.correo.toLowerCase();
    const firstName = store.clientProfile.nombre.split(" ")[0]?.toLowerCase() ?? "";
    return store.giftcards.filter(
      (g) =>
        g.para_correo?.toLowerCase() === emailLower ||
        g.comprador_correo.toLowerCase() === emailLower ||
        (firstName && g.para_nombre.toLowerCase().includes(firstName))
    );
  }, [store]);

  function handleClaimCode(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = claimCode.trim().toUpperCase();
    if (!trimmed) {
      setClaimFeedback({ ok: false, text: "Ingresa un código de cupón o Giftcard." });
      return;
    }

    // Si es una Giftcard (GC-...) o coincide con una Giftcard existente, la activamos en su cuenta lista para reservar
    const isGiftcard =
      trimmed.startsWith("GC-") ||
      (store?.giftcards ?? []).some((g) => g.codigo.toUpperCase() === trimmed);

    if (isGiftcard) {
      const res = attachGiftcardToClientAccount(trimmed, store?.clientProfile.correo);
      setStore(res.state);
      setClaimFeedback({
        ok: res.ok,
        text: res.message,
        readyGiftcard: res.giftcard
          ? {
              codigo: res.giftcard.codigo,
              servicioId: res.giftcard.servicio_id,
              servicioNombre: res.giftcard.servicio_nombre,
            }
          : undefined,
      });
      if (res.ok) {
        setClaimCode("");
        showToast("¡Giftcard disponible en tu cuenta! Ahora elige fecha para usarla.");
      }
      return;
    }

    const res = claimCouponCodeForClient(trimmed);
    setStore(res.state);
    setClaimFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setClaimCode("");
      showToast(res.message);
    }
  }

  function handleClientLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError("Ingresa tu correo y contraseña (o usa el usuario demo prellenado).");
      return;
    }
    setLoginError(null);
    setLoggedIn(true);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("lumica_client_active", "1");
    }
  }

  function handleClientLogout() {
    setLoggedIn(false);
    setMobileMenuOpen(false);
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("lumica_client_active");
    }
  }

  function handleRedeem(reward: { titulo: string; descuentoClp: number; costoPuntos: number }) {
    const res = redeemPointsReward(reward);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    setStore(res.state);
    showToast(`¡Premio canjeado! Código ${res.cupon.codigo} listo para usar en /reservar.`);
  }

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const next = updateClientProfile({
      nombre: profNombre.trim() || "Camila Araya",
      telefono: profTelefono.trim(),
      correo: profCorreo.trim(),
      cumpleanos: profCumple,
      recibirRecordatorioMismoDia: prefRecMismoDia,
      recibirOfertasWhatsApp: prefOfertas,
    });
    setStore(next);
    showToast("Tus datos y preferencias fueron guardados.");
  }

  const navItems: Array<{
    id: ClientTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "reservas", label: "Mis Reservas", shortLabel: "Reservas", icon: Calendar },
    {
      id: "beneficios",
      label: "Beneficios (Cupones, Puntos y GC)",
      shortLabel: "Beneficios",
      icon: Award,
    },
    {
      id: "profesionales",
      label: "Profesionales y Servicios",
      shortLabel: "Equipo",
      icon: Users,
    },
    { id: "datos", label: "Mis Datos", shortLabel: "Mis Datos", icon: User },
    { id: "ayuda", label: "Centro de Ayuda", shortLabel: "Ayuda", icon: HelpCircle },
    { id: "politicas", label: "Políticas", shortLabel: "Políticas", icon: FileText },
    { id: "contacto", label: "Contacto", shortLabel: "Contacto", icon: Phone },
  ];

  const activeNavObj = navItems.find((n) => n.id === activeTab) ?? navItems[0];
  const profile = store?.clientProfile;

  // Pantalla de inicio de sesión para mostrarle al cliente cómo accede una clienta (1 clic prellenado)
  if (!loggedIn) {
    return (
      <div className="min-h-screen bg-lumica-hero flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl bg-white border border-lumica-100 shadow-2xl shadow-lumica-500/10 p-6 sm:p-9">
          <div className="flex flex-col items-center text-center">
            <LumicaCrest size="lg" />
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-lumica-50 border border-lumica-200 px-3 py-1 text-[11px] font-semibold text-lumica-600">
              <Sparkles className="w-3 h-3" /> Acceso Clientas · Club Lumica
            </span>
            <h1 className="mt-3 font-serif text-2xl sm:text-3xl font-bold text-ink">
              Iniciar sesión
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-ink-muted">
              Revisa tus reservas, canjea puntos y accede a ofertas exclusivas.
            </p>
          </div>

          <form onSubmit={handleClientLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Correo</label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Contraseña</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none px-3.5 py-2.5 text-sm"
              />
            </div>

            {loginError && <p className="text-xs text-rose-600 font-medium">{loginError}</p>}

            <button
              type="submit"
              className="w-full rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold text-sm py-3.5 shadow-pink transition-all"
            >
              Ingresar como Clienta (Demo)
            </button>
          </form>

          <div className="mt-4 rounded-xl bg-lumica-50/70 border border-lumica-100 p-3 text-[11px] text-ink-muted text-center">
            <p className="font-semibold text-ink">Usuario demo ya cargado (solo presiona Ingresar):</p>
            <p className="mt-0.5 font-mono text-lumica-700">
              clienta@lumicabeauty.cl · demo123
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <BackButton href="/" label="Volver al inicio" forceHome />
            <Link href="/admin" className="font-bold text-lumica-600 hover:underline">
              ¿Admin? Entrar aquí →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FB] pb-16 overflow-x-clip">
      {/* Header limpio sin título duplicado ni solapamiento en móvil */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <Link href="/" className="flex items-center shrink-0" aria-label="Volver a Lumica Beauty">
              <LumicaCrest size="sm" />
            </Link>
            <span className="hidden sm:inline-flex items-center border-l border-gray-200 pl-3 text-xs text-lumica-600 font-semibold whitespace-nowrap">
              Hola, {profile?.nombre.split(" ")[0] ?? "Camila"} ✨
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0">
            <button
              type="button"
              onClick={() => {
                setBeneficiosSubTab("puntos");
                selectTab("beneficios");
              }}
              className="inline-flex items-center gap-1 rounded-full bg-lumica-50 border border-lumica-200 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold text-lumica-600"
            >
              <Award className="w-3.5 h-3.5 shrink-0" /> {profile?.puntos ?? 350} pts
            </button>
            <Link
              href="/reservar?from=mi-cuenta"
              className="rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-[11px] sm:text-xs font-bold px-3 sm:px-3.5 py-2 shadow-pink"
            >
              Reservar
            </Link>
            <button
              type="button"
              onClick={handleClientLogout}
              className="inline-flex items-center gap-1 rounded-xl border border-gray-200 hover:bg-rose-50 hover:text-rose-600 text-ink-muted text-xs font-semibold px-2 sm:px-2.5 py-2"
              title="Cerrar sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* BARRA MÓVIL FIJA Y OBVIA (saludo limpio arriba + 4 accesos sin solapamientos) */}
      <div className="lg:hidden sticky top-16 z-20 bg-[#F8F9FB]/95 backdrop-blur-md border-b border-lumica-100 px-3 py-2 space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <p className="text-xs font-bold text-lumica-600">
            Hola, {profile?.nombre.split(" ")[0] ?? "Camila"} ✨
          </p>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
            {profile?.nivel ?? "Brillo Rosa"}
          </span>
        </div>
        {/* Accesos directos siempre visibles en 1 fila (un cliente nuevo los ve al instante) */}
        <div className="grid grid-cols-4 gap-1.5">
          {(["reservas", "beneficios"] as const).map((tabId) => {
            const item = navItems.find((n) => n.id === tabId)!;
            const Icon = item.icon;
            const active = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => selectTab(tabId)}
                className={`rounded-xl py-2 px-1.5 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-all ${
                  active
                    ? "bg-lumica-500 text-white shadow-sm"
                    : "bg-white border border-gray-200 text-ink-muted"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}

          <Link
            href="/giftcards?from=mi-cuenta"
            className="rounded-xl py-2 px-1.5 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold bg-white border border-lumica-200 text-lumica-600 hover:bg-lumica-50 transition-all"
          >
            <Gift className="w-4 h-4" />
            <span>Regalar</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className={`rounded-xl py-2 px-1.5 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-all ${
              mobileMenuOpen || !["reservas", "beneficios"].includes(activeTab)
                ? "bg-ink text-white shadow-sm"
                : "bg-white border border-lumica-200 text-lumica-600"
            }`}
          >
            <Menu className="w-4 h-4" />
            <span className="inline-flex items-center gap-0.5">
              Menú <ChevronDown className={`w-3 h-3 transition-transform ${mobileMenuOpen ? "rotate-180" : ""}`} />
            </span>
          </button>
        </div>

        {/* Menú desplegable completo en 2 columnas (igual que /admin) */}
        {mobileMenuOpen && (
          <div className="rounded-2xl bg-white border border-lumica-200 p-3 shadow-xl space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-ink-muted px-1">
              <span className="font-bold text-lumica-600 uppercase tracking-wider">
                Secciones de Mi Cuenta
              </span>
              <span>Actual: {activeNavObj.label}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`rounded-xl px-3 py-2.5 text-left flex items-center gap-2 text-xs font-bold transition-all ${
                      active
                        ? "bg-lumica-500 text-white shadow-sm"
                        : "bg-gray-50 text-ink hover:bg-lumica-50 hover:text-lumica-600"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
              <BackButton href="/" label="Volver al inicio" forceHome />
              <Link href="/admin" className="text-xs font-bold text-lumica-600 hover:underline">
                Ir a /admin →
              </Link>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl bg-ink text-white text-xs sm:text-sm font-medium px-5 py-3 shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-lumica-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-3 sm:px-6 pt-5 lg:pt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation (SOLO DESKTOP — en celular ya está la barra fija superior!) */}
        <aside className="hidden lg:block lg:col-span-3 space-y-4 lg:sticky lg:top-24">
          <div className="rounded-3xl bg-giftcard-gradient p-5 text-white shadow-pink">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/80">
              CLUB LUMICA · {profile?.nivel ?? "BRILLO ROSA"}
            </p>
            <p className="mt-1 font-serif text-xl font-bold">{profile?.nombre ?? "Camila Araya"}</p>
            <p className="text-xs text-white/85">{profile?.correo ?? "clienta@lumicabeauty.cl"}</p>
            <div className="mt-4 pt-3 border-t border-white/25 flex items-baseline justify-between">
              <span className="text-xs text-white/90">Tus puntos</span>
              <span className="font-serif text-2xl font-bold">{profile?.puntos ?? 350} pts</span>
            </div>
          </div>

          <nav className="rounded-2xl bg-white border border-gray-200/80 p-2 shadow-xs space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-left transition-all ${
                    active
                      ? "bg-lumica-500 text-white shadow-sm"
                      : "text-ink-muted hover:bg-lumica-50 hover:text-lumica-600"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <Link
              href="/giftcards?from=mi-cuenta"
              className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-left text-lumica-600 bg-lumica-50/70 hover:bg-lumica-100/70 transition-all"
            >
              <Gift className="w-4 h-4 shrink-0" />
              <span>Regalar una Giftcard →</span>
            </Link>
          </nav>

          <div className="flex flex-col gap-2">
            <BackButton href="/" label="Volver a la portada" />
            <Link
              href="/admin"
              className="block rounded-2xl bg-white border border-gray-200/80 hover:border-lumica-300 p-3 text-center text-xs font-semibold text-ink-muted hover:text-lumica-600 transition-colors"
            >
              Cambiar a Panel Admin (/admin) →
            </Link>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="lg:col-span-9 space-y-5">
          {/* ================= 1. MIS RESERVAS + BOTÓN DIRECTO A AGENDAR ================= */}
          {activeTab === "reservas" && (
            <>
              {/* Tarjeta limpia para ir directo al agendador completo (sin select raro en celular) */}
              <section className="rounded-3xl bg-gradient-to-r from-lumica-50 via-white to-lumica-50/70 border border-lumica-200 p-5 sm:p-6 shadow-soft">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                      <Sparkles className="w-3.5 h-3.5" /> AGENDA ONLINE 24/7
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-bold text-ink">
                      ¿Lista para tu próxima cita?
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-ink-muted">
                      Elige tu servicio, especialista y bloque horario disponible en el agendador
                      completo.
                    </p>
                  </div>

                  <Link
                    href="/reservar?from=mi-cuenta"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold text-sm px-6 py-3.5 shadow-pink shrink-0 transition-all"
                  >
                    <CalendarPlus className="w-5 h-5" />
                    Agendar servicio
                  </Link>
                </div>

                {/* Accesos rápidos a servicios populares sin dropdown feo */}
                <div className="mt-5 pt-4 border-t border-lumica-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle mb-2.5">
                    O elige rápido un servicio favorito:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {activeServicios.slice(0, 3).map((s) => (
                      <Link
                        key={s.id}
                        href={`/reservar?servicio=${s.id}&from=mi-cuenta`}
                        className="rounded-xl bg-white border border-lumica-200/80 hover:border-lumica-500 px-3.5 py-3 flex items-center justify-between gap-2 transition-all shadow-2xs"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-ink truncate">{s.nombre}</p>
                          <p className="text-[11px] text-ink-subtle">{s.duracion_min} min</p>
                        </div>
                        <span className="font-serif text-sm font-bold text-lumica-600 shrink-0">
                          {formatCLP(s.precio)}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>

              <section className="rounded-2xl bg-white border border-gray-200/80 p-5 sm:p-6 shadow-xs">
                <h2 className="font-serif text-xl font-bold text-ink mb-4">
                  Mis reservas ({clientCitas.length})
                </h2>

                <div className="space-y-3">
                  {clientCitas.map((c) => {
                    const srv = (store?.servicios ?? SERVICIOS_LUMICA).find(
                      (s) => s.id === c.servicio_id
                    );
                    const canCancel = c.estado === "pendiente" || c.estado === "confirmada";
                    return (
                      <div
                        key={c.id}
                        className="rounded-2xl border border-gray-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-sm text-ink">
                              {srv?.nombre ?? "Servicio"}
                            </p>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                c.estado === "confirmada"
                                  ? "bg-lumica-50 text-lumica-600"
                                  : c.estado === "completada"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : c.estado === "cancelada"
                                  ? "bg-rose-50 text-rose-600"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {c.estado}
                            </span>
                          </div>
                          <p className="text-xs text-ink-muted mt-1 capitalize">
                            {formatFriendlyDate(c.fecha_local)} · {c.hora_inicio_local} -{" "}
                            {c.hora_fin_local} hrs · {c.profesional_nombre}
                          </p>
                          {c.estado === "cancelada" && c.motivo_cancelacion && (
                            <p className="mt-1.5 text-[11px] font-medium text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-2.5 py-1 inline-block">
                              Aviso del salón: {c.motivo_cancelacion}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-gray-100">
                          <span className="font-serif font-bold text-lumica-600">
                            {formatCLP(c.precio_cobrado)}
                          </span>
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => {
                                setStore(updateCitaStatus(c.id, "cancelada"));
                                showToast("Reserva cancelada. El bloque quedó libre al instante.");
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-semibold px-3 py-1.5"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Cancelar
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* ================= 2. BENEFICIOS UNIFICADOS (CUPONES, GIFTCARDS Y PUNTOS) ================= */}
          {activeTab === "beneficios" && (
            <div className="space-y-5">
              {/* Sub-pestañas limpias dentro de Beneficios para no llenar el menú */}
              <div className="rounded-2xl bg-white border border-gray-200/80 p-2 shadow-xs grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBeneficiosSubTab("cupones_gc")}
                  className={`rounded-xl py-2.5 px-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                    beneficiosSubTab === "cupones_gc"
                      ? "bg-lumica-500 text-white shadow-pink"
                      : "text-ink-muted hover:bg-lumica-50 hover:text-lumica-600"
                  }`}
                >
                  <Tag className="w-4 h-4 shrink-0" />
                  <span>
                    Cupones & Giftcards (
                    {clientOfertas.length +
                      (profile?.cupones.filter((c) => !c.usado).length ?? 0) +
                      clientGiftcards.filter((g) => g.estado !== "canjeada").length}
                    )
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setBeneficiosSubTab("puntos")}
                  className={`rounded-xl py-2.5 px-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                    beneficiosSubTab === "puntos"
                      ? "bg-lumica-500 text-white shadow-pink"
                      : "text-ink-muted hover:bg-lumica-50 hover:text-lumica-600"
                  }`}
                >
                  <Award className="w-4 h-4 shrink-0" />
                  <span>Mis Puntos ({profile?.puntos ?? 0} pts)</span>
                </button>
              </div>

              {beneficiosSubTab === "cupones_gc" && (
                <>
                  {/* Caja simple: Canjear código */}
                  <section className="rounded-2xl bg-white border border-lumica-200 p-4 sm:p-5 shadow-xs space-y-3">
                    <h2 className="font-sans text-base font-bold text-ink">
                      Canjear cupón o Giftcard
                    </h2>

                    <form
                      onSubmit={handleClaimCode}
                      className="flex flex-col sm:flex-row gap-2"
                    >
                      <input
                        type="text"
                        value={claimCode}
                        onChange={(e) => {
                          setClaimCode(e.target.value.toUpperCase());
                          setClaimFeedback(null);
                        }}
                        placeholder="Código (ej: GC-DEMO-2026 o LUMICA10)"
                        className="flex-1 rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-mono font-bold uppercase outline-none focus:border-lumica-400"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs sm:text-sm font-bold px-5 py-2.5 shadow-pink shrink-0"
                      >
                        Canjear
                      </button>
                    </form>

                    {claimFeedback && (
                      <div
                        className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border flex flex-wrap items-center justify-between gap-2 ${
                          claimFeedback.ok
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : "bg-rose-50 border-rose-200 text-rose-700"
                        }`}
                      >
                        <span>{claimFeedback.text}</span>
                        {claimFeedback.ok && claimFeedback.readyGiftcard && (
                          <Link
                            href={`/reservar?servicio=${claimFeedback.readyGiftcard.servicioId ?? ""}&promo=${claimFeedback.readyGiftcard.codigo}&giftcard=1&from=mi-cuenta`}
                            className="rounded-lg bg-emerald-600 text-white font-bold px-3 py-1.5"
                          >
                            Elegir fecha y hora →
                          </Link>
                        )}
                      </div>
                    )}
                  </section>

                  {/* Giftcards disponibles (compacto) */}
                  {clientGiftcards.length > 0 && (
                    <section className="rounded-2xl bg-white border border-gray-200/80 p-4 sm:p-5 shadow-xs space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-sans text-base font-bold text-ink">
                          Giftcards ({clientGiftcards.filter((g) => g.estado !== "canjeada").length} disponibles)
                        </h3>
                        <Link
                          href="/giftcards?from=mi-cuenta"
                          className="text-xs font-bold text-lumica-600 hover:underline"
                        >
                          Regalar →
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {clientGiftcards.map((gc) => {
                          const isRedeemed = gc.estado === "canjeada";
                          return (
                            <div
                              key={gc.id}
                              className={`rounded-2xl p-4 flex flex-col justify-between gap-3 border ${
                                isRedeemed
                                  ? "bg-gray-50 border-gray-200 text-ink-muted"
                                  : "bg-giftcard-gradient border-transparent text-white shadow-md"
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase">
                                  <span className="font-mono">{gc.codigo}</span>
                                  <span>{isRedeemed ? "Canjeada" : "Disponible"}</span>
                                </div>
                                <p className="mt-1 font-bold text-sm leading-snug">
                                  {gc.servicio_nombre} · {formatCLP(gc.monto)}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                {!isRedeemed ? (
                                  <Link
                                    href={`/reservar?servicio=${gc.servicio_id ?? ""}&promo=${gc.codigo}&giftcard=1&from=mi-cuenta`}
                                    className="flex-1 text-center rounded-xl bg-white text-lumica-600 text-xs font-bold px-3 py-2"
                                  >
                                    Elegir fecha →
                                  </Link>
                                ) : (
                                  <span className="text-[11px] font-semibold">Código invalidado</span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openPrintableGiftcardPdf(gc)}
                                  className={`rounded-xl text-xs font-bold px-3 py-2 ${
                                    isRedeemed
                                      ? "bg-white border border-gray-200 text-ink"
                                      : "bg-white/20 text-white"
                                  }`}
                                >
                                  PDF
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Cupones disponibles (simple, con fecha "Válido hasta") */}
                  <section className="rounded-2xl bg-white border border-gray-200/80 p-4 sm:p-5 shadow-xs space-y-3">
                    <h3 className="font-sans text-base font-bold text-ink">
                      Cupones disponibles (
                      {clientOfertas.length + (profile?.cupones.filter((c) => !c.usado).length ?? 0)})
                    </h3>

                    {clientOfertas.length === 0 &&
                    (profile?.cupones.filter((c) => !c.usado).length ?? 0) === 0 ? (
                      <p className="text-xs text-ink-muted py-4 text-center">
                        No tienes cupones disponibles por ahora.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {clientOfertas.map((of) => (
                          <div
                            key={of.id}
                            className="rounded-xl border border-lumica-200/80 bg-lumica-50/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-lumica-500 text-white text-[11px] font-bold px-2.5 py-0.5">
                                  {of.tipo === "porcentaje"
                                    ? `-${of.valor}%`
                                    : `-${formatCLP(of.valor)}`}
                                </span>
                                <code className="font-mono text-xs font-bold text-lumica-700">
                                  {of.codigo}
                                </code>
                                {of.origen === "cumpleanos" && (
                                  <span className="rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5">
                                    Cumpleaños
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-bold text-ink mt-1">{of.titulo}</p>
                              {of.validoHasta && (
                                <p className="text-[11px] text-ink-muted">
                                  Válido hasta {formatChileanDate(of.validoHasta)}
                                </p>
                              )}
                            </div>

                            <Link
                              href={`/reservar?promo=${of.codigo}&from=mi-cuenta`}
                              className="rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-3.5 py-2 shrink-0"
                            >
                              Usar →
                            </Link>
                          </div>
                        ))}

                        {(profile?.cupones ?? [])
                          .filter((c) => !c.usado)
                          .map((cp) => (
                            <div
                              key={cp.codigo}
                              className="rounded-xl border border-emerald-200 bg-emerald-50/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="rounded-full bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-0.5">
                                    -{formatCLP(cp.descuentoClp)}
                                  </span>
                                  <code className="font-mono text-xs font-bold text-emerald-800">
                                    {cp.codigo}
                                  </code>
                                </div>
                                <p className="text-xs font-bold text-ink mt-1">{cp.titulo}</p>
                                <p className="text-[11px] text-ink-muted">Canjeado con puntos</p>
                              </div>

                              <Link
                                href={`/reservar?promo=${cp.codigo}&from=mi-cuenta`}
                                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 shrink-0"
                              >
                                Usar →
                              </Link>
                            </div>
                          ))}
                      </div>
                    )}
                  </section>
                </>
              )}

              {/* ================= SUB-PESTAÑA: MIS PUNTOS ================= */}
              {beneficiosSubTab === "puntos" && profile && (
                <div className="space-y-5">
              <section className="rounded-2xl bg-white border border-gray-200/80 p-5 sm:p-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                      CLUB LUMICA PUNTOS
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-bold text-ink">
                      Tienes {profile.puntos} puntos disponibles
                    </h2>
                    <p className="text-xs text-ink-muted mt-1">
                      Acumula puntos con tus reservas y canjéalos por descuentos en tu próxima
                      visita.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-lumica-50 border border-lumica-200 px-5 py-3 text-center">
                    <p className="text-[11px] font-semibold text-lumica-700">Saldo actual</p>
                    <p className="font-serif text-3xl font-bold text-lumica-500">
                      {profile.puntos} pts
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(activePremios.length > 0 ? activePremios : REWARDS_CATALOG).map((rw) => {
                    const enough = profile.puntos >= rw.costoPuntos;
                    return (
                      <div
                        key={rw.id}
                        className="rounded-2xl border border-gray-200/80 p-5 flex flex-col justify-between"
                      >
                        <div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-lumica-50 text-lumica-600 text-[11px] font-bold px-2.5 py-0.5">
                            <Gift className="w-3 h-3" /> {rw.badge}
                          </span>
                          <h3 className="mt-3 font-semibold text-sm text-ink">{rw.titulo}</h3>
                          <p className="mt-2 font-serif text-xl font-bold text-lumica-500">
                            {rw.costoPuntos} pts
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!enough}
                          onClick={() => handleRedeem(rw)}
                          className={`mt-5 w-full rounded-xl py-2.5 text-xs font-bold transition-all ${
                            enough
                              ? "bg-lumica-500 hover:bg-lumica-600 text-white shadow-pink"
                              : "bg-gray-100 text-gray-400 cursor-not-allowed"
                          }`}
                        >
                          {enough ? "Canjear premio" : `Te faltan ${rw.costoPuntos - profile.puntos} pts`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {profile.cupones.length > 0 && (
                <section className="rounded-2xl bg-white border border-lumica-200 p-5 sm:p-6 shadow-xs">
                  <h3 className="font-serif text-lg font-bold text-ink mb-3">
                    Tus cupones canjeados
                  </h3>
                  <div className="space-y-2.5">
                    {profile.cupones.map((cp) => (
                      <div
                        key={cp.codigo}
                        className="rounded-xl bg-lumica-50/70 border border-lumica-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-ink">{cp.titulo}</p>
                          <p className="text-ink-muted">
                            Código: <strong className="font-mono text-lumica-700">{cp.codigo}</strong>{" "}
                            · Canjeado el {cp.canjeadoEn}
                          </p>
                        </div>
                        {cp.usado ? (
                          <span className="rounded-full bg-gray-200 text-gray-600 px-3 py-1 font-semibold">
                            Usado
                          </span>
                        ) : (
                          <Link
                            href={`/reservar?promo=${cp.codigo}&from=mi-cuenta`}
                            className="rounded-lg bg-lumica-500 text-white font-semibold px-3.5 py-1.5"
                          >
                            Aplicar en reserva →
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="rounded-2xl bg-white border border-gray-200/80 p-5 sm:p-6 shadow-xs">
                <h3 className="font-serif text-lg font-bold text-ink mb-3">
                  Movimientos de puntos
                </h3>
                <div className="divide-y divide-gray-100 text-xs sm:text-sm">
                  {profile.historialPuntos.map((m) => (
                    <div key={m.id} className="py-2.5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium text-ink">{m.concepto}</p>
                        <p className="text-[11px] text-ink-subtle">{m.fecha}</p>
                      </div>
                      <span
                        className={`font-bold ${
                          m.puntos > 0 ? "text-emerald-600" : "text-lumica-600"
                        }`}
                      >
                        {m.puntos > 0 ? `+${m.puntos}` : m.puntos} pts
                      </span>
                    </div>
                  ))}
                </div>
              </section>
                </div>
              )}
            </div>
          )}

          {/* ================= 4. PROFESIONALES Y SERVICIOS ================= */}
          {activeTab === "profesionales" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(activeProfesionales.length > 0
                  ? activeProfesionales
                  : [
                      {
                        id: NEGOCIO_LUMICA.especialista.id,
                        nombre: NEGOCIO_LUMICA.especialista.nombre,
                        rol: "Especialista Principal",
                        experiencia: NEGOCIO_LUMICA.especialista.experiencia,
                        especialidades: NEGOCIO_LUMICA.especialista.especialidades,
                        bio: NEGOCIO_LUMICA.especialista.bio,
                        fotoUrl: NEGOCIO_LUMICA.especialista.fotoUrl,
                      },
                    ]
                ).map((prof) => (
                  <section
                    key={prof.id}
                    className="rounded-2xl bg-white border border-gray-200/80 overflow-hidden shadow-xs flex flex-col sm:flex-row"
                  >
                    <div className="sm:w-36 h-44 sm:h-auto bg-lumica-50 flex items-center justify-center shrink-0 overflow-hidden">
                      {prof.fotoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={prof.fotoUrl}
                          alt={prof.nombre}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-giftcard-gradient text-white font-serif text-2xl font-bold flex items-center justify-center">
                          {prof.nombre.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="p-4 flex flex-col justify-between">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-ink">{prof.nombre}</h3>
                        <p className="text-[11px] text-lumica-600 font-semibold">{prof.rol}</p>
                        <p className="mt-2 text-xs text-ink-muted line-clamp-2">{prof.bio}</p>
                      </div>
                      <Link
                        href={`/reservar?profesional=${prof.id}&from=mi-cuenta`}
                        className="mt-3 inline-flex text-xs font-bold text-lumica-600 hover:underline"
                      >
                        Reservar con {prof.nombre.split(" ")[0]} →
                      </Link>
                    </div>
                  </section>
                ))}
              </div>

              <section className="rounded-2xl bg-white border border-gray-200/80 p-5 sm:p-6 shadow-xs">
                <h3 className="font-serif text-xl font-bold text-ink mb-4">
                  Catálogo de servicios ({activeServicios.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeServicios.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-gray-200/80 hover:border-lumica-300 p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-xs sm:text-sm text-ink truncate">
                          {s.nombre}
                        </p>
                        <p className="text-[11px] text-ink-subtle flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-lumica-400" /> {s.duracion_min} min ·{" "}
                          {s.categoria}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-serif font-bold text-lumica-500">
                          {formatCLP(s.precio)}
                        </p>
                        <Link
                          href={`/reservar?servicio=${s.id}&from=mi-cuenta`}
                          className="text-[11px] font-semibold text-lumica-600 hover:underline"
                        >
                          Reservar →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ================= 5. MIS DATOS ================= */}
          {activeTab === "datos" && (
            <section className="rounded-2xl bg-white border border-gray-200/80 p-5 sm:p-6 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                PERFIL PERSONAL
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-ink">Mis Datos</h2>
              <p className="text-xs text-ink-muted mt-1">
                Usamos tu WhatsApp para enviarte la confirmación y el recordatorio el mismo día de
                tu cita.
              </p>

              <form onSubmit={handleSaveProfile} className="mt-6 space-y-4 max-w-xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Nombre completo
                    </label>
                    <input
                      type="text"
                      value={profNombre}
                      onChange={(e) => setProfNombre(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">WhatsApp</label>
                    <input
                      type="tel"
                      value={profTelefono}
                      onChange={(e) => setProfTelefono(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Correo</label>
                    <input
                      type="email"
                      value={profCorreo}
                      onChange={(e) => setProfCorreo(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Cumpleaños (regalo de puntos 🎂)
                    </label>
                    <input
                      type="date"
                      value={profCumple}
                      onChange={(e) => setProfCumple(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                    />
                  </div>
                </div>

                <div className="pt-3 space-y-2.5">
                  <label className="flex items-center gap-3 text-xs sm:text-sm text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prefRecMismoDia}
                      onChange={(e) => setPrefRecMismoDia(e.target.checked)}
                      className="rounded border-gray-300 text-lumica-500 focus:ring-lumica-400"
                    />
                    Recibir recordatorio automático por WhatsApp el mismo día de mi cita
                  </label>
                  <label className="flex items-center gap-3 text-xs sm:text-sm text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prefOfertas}
                      onChange={(e) => setPrefOfertas(e.target.checked)}
                      className="rounded border-gray-300 text-lumica-500 focus:ring-lumica-400"
                    />
                    Recibir promociones y cupos liberados de último minuto
                  </label>
                </div>

                <button
                  type="submit"
                  className="rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-semibold text-sm px-6 py-3 shadow-pink"
                >
                  Guardar cambios
                </button>
              </form>

              {/* Seguridad de acceso de clienta (correo + contraseña censurada) */}
              <div className="mt-8 pt-6 border-t border-gray-100 max-w-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                      ACCESO DE TU CUENTA
                    </p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Contraseña actual:{" "}
                      <span className="font-mono font-bold tracking-[0.2em] text-ink select-none">
                        ••••••••••
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowClientPwdForm((v) => !v);
                      setCPwdError(null);
                    }}
                    className="rounded-xl border border-lumica-200 bg-lumica-50 hover:bg-lumica-100 text-lumica-700 text-xs font-bold px-3.5 py-2"
                  >
                    {showClientPwdForm ? "Cancelar" : "Cambiar contraseña"}
                  </button>
                </div>

                {showClientPwdForm && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setCPwdError(null);
                      if (cPwdActual !== clientPwdDemo) {
                        setCPwdError("Tu contraseña actual no coincide.");
                        return;
                      }
                      if (cPwdNueva.length < 6) {
                        setCPwdError("La nueva contraseña debe tener al menos 6 caracteres.");
                        return;
                      }
                      if (cPwdNueva !== cPwdConfirm) {
                        setCPwdError("Las dos contraseñas nuevas no coinciden.");
                        return;
                      }
                      setClientPwdDemo(cPwdNueva);
                      setLoginPassword(cPwdNueva);
                      setCPwdActual("");
                      setCPwdNueva("");
                      setCPwdConfirm("");
                      setShowClientPwdForm(false);
                      showToast("Contraseña actualizada correctamente.");
                    }}
                    className="rounded-2xl bg-[#FAFAFC] border border-gray-200 p-4 space-y-3 text-xs"
                  >
                    <div>
                      <label className="block font-semibold text-ink mb-1">Contraseña actual *</label>
                      <input
                        type="password"
                        required
                        value={cPwdActual}
                        onChange={(e) => setCPwdActual(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-ink mb-1">Nueva contraseña *</label>
                        <input
                          type="password"
                          required
                          value={cPwdNueva}
                          onChange={(e) => setCPwdNueva(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-ink mb-1">
                          Confirmar contraseña *
                        </label>
                        <input
                          type="password"
                          required
                          value={cPwdConfirm}
                          onChange={(e) => setCPwdConfirm(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
                        />
                      </div>
                    </div>
                    {cPwdError && (
                      <p className="text-xs font-semibold text-rose-600">{cPwdError}</p>
                    )}
                    <button
                      type="submit"
                      className="rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold px-4 py-2 text-xs shadow-pink"
                    >
                      Guardar nueva contraseña
                    </button>
                  </form>
                )}
              </div>
            </section>
          )}

          {/* ================= 6. CENTRO DE AYUDA ================= */}
          {activeTab === "ayuda" && (
            <section className="rounded-2xl bg-white border border-gray-200/80 p-5 sm:p-6 shadow-xs space-y-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                  SOPORTE Y DUDAS
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-ink">Centro de Ayuda</h2>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={helpQuery}
                  onChange={(e) => setHelpQuery(e.target.value)}
                  placeholder="Busca sobre lifting, técnica coreana, giftcards o reservas..."
                  className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none pl-10 pr-4 py-2.5 text-sm"
                />
              </div>

              <div className="space-y-3">
                {filteredFaqs.map((faq) => (
                  <div
                    key={faq.pregunta}
                    className="rounded-xl bg-gray-50/80 border border-gray-100 p-4"
                  >
                    <p className="font-semibold text-sm text-ink">{faq.pregunta}</p>
                    <p className="mt-1.5 text-xs sm:text-sm text-ink-muted leading-relaxed">
                      {faq.respuesta}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ================= 7. POLÍTICAS ================= */}
          {activeTab === "politicas" && (
            <section className="rounded-2xl bg-white border border-gray-200/80 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-lumica-500">
                <Shield className="w-5 h-5" />
                <span className="text-[11px] font-bold uppercase tracking-[0.16em]">
                  TRANSPARENCIA Y CUIDADO
                </span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-ink">
                Políticas de Lumica Beauty
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="rounded-2xl bg-lumica-50/60 border border-lumica-100 p-4">
                  <h3 className="font-bold text-ink">1. Cancelaciones y reagendamiento</h3>
                  <p className="mt-1.5 text-ink-muted leading-relaxed">
                    Puedes cancelar o reagendar sin costo hasta 12 horas antes de tu cita desde Mi
                    Cuenta o respondiendo al bot de WhatsApp.
                  </p>
                </div>
                <div className="rounded-2xl bg-lumica-50/60 border border-lumica-100 p-4">
                  <h3 className="font-bold text-ink">2. Puntualidad y atrasos</h3>
                  <p className="mt-1.5 text-ink-muted leading-relaxed">
                    Contamos con una tolerancia máxima de 10 minutos para no perjudicar a la
                    siguiente clienta de la agenda.
                  </p>
                </div>
                <div className="rounded-2xl bg-lumica-50/60 border border-lumica-100 p-4">
                  <h3 className="font-bold text-ink">3. Privacidad de datos (RLS)</h3>
                  <p className="mt-1.5 text-ink-muted leading-relaxed">
                    Tu teléfono y datos personales están protegidos mediante políticas Row Level
                    Security y se usan exclusivamente para coordinar tus citas y recordatorios.
                  </p>
                </div>
                <div className="rounded-2xl bg-lumica-50/60 border border-lumica-100 p-4">
                  <h3 className="font-bold text-ink">4. Giftcards y puntos</h3>
                  <p className="mt-1.5 text-ink-muted leading-relaxed">
                    Las giftcards tienen vigencia de 1 mes desde la validación de transferencia. Los
                    puntos Club Lumica no caducan mientras mantengas al menos 1 visita al año.
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* ================= 8. CONTACTO ================= */}
          {activeTab === "contacto" && (
            <section className="rounded-2xl bg-white border border-gray-200/80 p-5 sm:p-6 shadow-xs space-y-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                  HABLA CON NOSOTRAS
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-ink">
                  Contacto y Ubicación
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-2xl border border-gray-200/80 p-4 flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-lumica-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-ink">Dirección</p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {store?.siteContent.direccion ?? NEGOCIO_LUMICA.direccion}
                    </p>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                        store?.siteContent.mapaQuery ?? NEGOCIO_LUMICA.direccion
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block mt-2 text-xs font-semibold text-lumica-600 hover:underline"
                    >
                      Abrir en Google Maps →
                    </a>
                  </div>
                </div>
                <div className="rounded-2xl border border-gray-200/80 p-4 flex items-start gap-3">
                  <Phone className="w-5 h-5 text-lumica-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-ink">Teléfono / WhatsApp</p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {store?.siteContent.telefonoDisplay ?? NEGOCIO_LUMICA.telefonoDisplay}
                    </p>
                    <a
                      href={`https://wa.me/${
                        store?.siteContent.telefonoWhatsapp ?? NEGOCIO_LUMICA.telefonoAdmin
                      }`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-emerald-600 hover:underline"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Escribir por WhatsApp
                    </a>
                  </div>
                </div>
                <div className="rounded-2xl border border-gray-200/80 p-4 flex items-start gap-3">
                  <Mail className="w-5 h-5 text-lumica-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-ink">Correo electrónico</p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {store?.siteContent.correo ?? NEGOCIO_LUMICA.correo}
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl border border-gray-200/80 p-4 flex items-start gap-3">
                  <Instagram className="w-5 h-5 text-lumica-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-ink">Instagram</p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {NEGOCIO_LUMICA.instagramHandle} ·{" "}
                      {store?.siteContent.horario ?? NEGOCIO_LUMICA.horarioResumen}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
