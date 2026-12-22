"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Award,
  BarChart3,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  Database,
  Edit3,
  Eye,
  EyeOff,
  FileDown,
  Gift,
  LayoutTemplate,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Plus,
  RefreshCcw,
  Scissors,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { BackButton } from "./BackButton";
import { ConfirmActionModal, ConfirmDialogState } from "./ConfirmActionModal";
import { LumicaCrest } from "./LumicaCrest";
import { AdminSiteEditor } from "./AdminSiteEditor";
import { AdminPointsManager } from "./AdminPointsManager";
import { AdminAgendaView } from "./AdminAgendaView";
import { AdminClientsManager } from "./AdminClientsManager";
import { AdminSecurityPanel } from "./AdminSecurityPanel";
import { HelperDashboard } from "./HelperDashboard";
import { openPrintableGiftcardPdf } from "@/lib/giftcard-pdf";
import {
  Cita,
  EstadoCita,
  NEGOCIO_LUMICA,
  Profesional,
  SERVICIOS_LUMICA,
  SERVICE_CATEGORIES,
  SERVICE_IMAGE_PRESETS,
  ServiceCategory,
  Servicio,
  defaultImageForCategory,
  formatCLP,
  truncateText,
} from "@/lib/data";
import {
  addDays,
  buildAdminAlertText,
  buildCancellationNoticeText,
  buildClientConfirmationText,
  buildSameDayReminderText,
  buildWhatsAppCancellationLink,
  buildWhatsAppReminderLink,
  formatChileanDate,
  formatFriendlyDate,
  formatLocalDateISO,
  timeToMinutes,
} from "@/lib/booking-engine";
import {
  ADMIN_SESSION_STORAGE_KEY,
  DemoStoreState,
  addCuponAdmin,
  addProfesional,
  addServicio,
  adjustAllServicePrices,
  archiveCompletedCitas,
  cancelCitaWithNotification,
  cleanSingleHistoryCita,
  deleteCuponAdmin,
  deleteGiftcardSolicitud,
  deleteProfesional,
  deleteServicio,
  getCouponDaysLeft,
  isCouponExhausted,
  isCouponExpired,
  loadDemoState,
  markReminderSent,
  purgeCitasByEstado,
  resetDemoState,
  saveDemoState,
  startSingleAdminSession,
  updateBancoTransferencia,
  updateBotConfig,
  updateCitaStatus,
  updateCuponAdmin,
  updateGiftcardEstado,
  updateProfesional,
  updateServicio,
  updateSiteContent,
  verifyAdminCredentials,
  verifyHelperCredentials,
} from "@/lib/demo-store";
import { compressImageFileToDataUrl } from "@/lib/image-utils";

const AdminStatsPanel = dynamic(() => import("./AdminStatsPanel"), {
  ssr: false,
  loading: () => (
    <div className="rounded-2xl bg-white border border-gray-100 p-10 text-center text-sm text-ink-muted">
      Cargando módulo de estadísticas y exportación Excel...
    </div>
  ),
});

type AdminTab =
  | "agenda"
  | "clientas"
  | "portada"
  | "servicios"
  | "equipo"
  | "cupones"
  | "puntos"
  | "giftcards"
  | "manana"
  | "estadisticas"
  | "horarios"
  | "seguridad"
  | "arquitectura";

export function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState(false);
  const [loggedInHelper, setLoggedInHelper] = useState<Profesional | null>(null);
  const [agendaProfId, setAgendaProfId] = useState<string>(NEGOCIO_LUMICA.especialista.id);
  const [mySessionId, setMySessionId] = useState<string | null>(null);
  const [sessionKickedMsg, setSessionKickedMsg] = useState<string | null>(null);
  const [email, setEmail] = useState("admin@lumicabeauty.cl");
  const [password, setPassword] = useState("lumica2026");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [store, setStore] = useState<DemoStoreState | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("agenda");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modal cancelar cita + notificar por WhatsApp
  const [cancelTarget, setCancelTarget] = useState<Cita | null>(null);
  const [cancelMotivo, setCancelMotivo] = useState(
    "Imprevisto en el estudio — con gusto reagendamos tu hora."
  );
  const [canceledReceipt, setCanceledReceipt] = useState<{
    cita: Cita;
    servicioNombre: string;
    motivo: string;
    waLink: string;
  } | null>(null);

  // Servicios CRUD
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [showBulkPrices, setShowBulkPrices] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [srvNombre, setSrvNombre] = useState("");
  const [srvCategoria, setSrvCategoria] = useState<ServiceCategory>("Pestañas");
  const [srvPrecio, setSrvPrecio] = useState("25000");
  const [srvDuracion, setSrvDuracion] = useState("60");
  const [srvDesc, setSrvDesc] = useState("");
  const [srvImagenUrl, setSrvImagenUrl] = useState("/images/gallery-lashes.jpg");
  const [srvMostrarIncluye, setSrvMostrarIncluye] = useState(true);
  const [srvIncluyeItems, setSrvIncluyeItems] = useState<string[]>([
    "Atención personalizada en estudio",
    "Insumos profesionales certificados",
  ]);
  const [srvRecomendado, setSrvRecomendado] = useState(false);
  const [bulkMode, setBulkMode] = useState<"monto" | "porcentaje">("monto");
  const [bulkAmount, setBulkAmount] = useState("1000");

  // Equipo / Trabajadores CRUD + subida de foto + títulos editables
  const [showAddProfForm, setShowAddProfForm] = useState(false);
  const [editingProfId, setEditingProfId] = useState<string | null>(null);
  const [profNombre, setProfNombre] = useState("");
  const [profRol, setProfRol] = useState("Ayudante / Manicurista");
  const [profTitulo, setProfTitulo] = useState("");
  const [profExperiencia, setProfExperiencia] = useState("");
  const [profInstagram, setProfInstagram] = useState("");
  const [profCorreo, setProfCorreo] = useState("");
  const [profPassword, setProfPassword] = useState("ayudante123");
  const [profBio, setProfBio] = useState("");
  const [profFoto, setProfFoto] = useState<string>("");
  const [profSpecs, setProfSpecs] = useState<string[]>(["Manicure", "Esmaltado permanente"]);
  const [profCustomSpec, setProfCustomSpec] = useState("");
  const [profActivo, setProfActivo] = useState(true);

  // Encabezado editable de la sección Equipo en la portada
  const [editingTeamHeading, setEditingTeamHeading] = useState(false);
  const [teamEyebrowInput, setTeamEyebrowInput] = useState("QUIÉN TE ATIENDE");
  const [teamTitleInput, setTeamTitleInput] = useState(`El equipo de ${NEGOCIO_LUMICA.nombre}`);

  // Cupones CRUD
  const [showAddCuponForm, setShowAddCuponForm] = useState(false);
  const [cupCodigo, setCupCodigo] = useState("");
  const [cupTitulo, setCupTitulo] = useState("");
  const [cupTipo, setCupTipo] = useState<"porcentaje" | "monto_fijo">("porcentaje");
  const [cupValor, setCupValor] = useState("15");
  const [cupDiasVigencia, setCupDiasVigencia] = useState("15");
  const [cupMaxUsos, setCupMaxUsos] = useState("10");
  const [cupDesc, setCupDesc] = useState("");
  const [cupAsignadoA, setCupAsignadoA] = useState("todas");
  const [cupCustomClient, setCupCustomClient] = useState("");

  // Bloqueos (Día completo vs Rango horario — Fecha chilena Día/Mes/Año, motivo opcional)
  const [blockMode, setBlockMode] = useState<"dia_completo" | "rango">("dia_completo");
  const [blockDia, setBlockDia] = useState("25");
  const [blockMes, setBlockMes] = useState("12");
  const [blockAnio, setBlockAnio] = useState(String(new Date().getFullYear()));
  const [blockStart, setBlockStart] = useState("13:00");
  const [blockEnd, setBlockEnd] = useState("14:30");
  const [blockMotivo, setBlockMotivo] = useState("");
  const [pendingBlockConflict, setPendingBlockConflict] = useState<{
    isoDate: string;
    diaCompleto: boolean;
    horaInicio: string;
    horaFin: string;
    motivo: string;
    affectedCitas: Cita[];
  } | null>(null);
  const [batchCanceledList, setBatchCanceledList] = useState<
    Array<{ cita: Cita; servicioNombre: string; waLink: string }>
  >([]);

  // Edición de datos bancarios para transferencias (solo Admin Supremo)
  const [editingBank, setEditingBank] = useState(false);
  const [bankBanco, setBankBanco] = useState(NEGOCIO_LUMICA.bancoDemo.banco);
  const [bankTipo, setBankTipo] = useState(NEGOCIO_LUMICA.bancoDemo.tipoCuenta);
  const [bankNumero, setBankNumero] = useState(NEGOCIO_LUMICA.bancoDemo.numeroCuenta);
  const [bankTitular, setBankTitular] = useState(NEGOCIO_LUMICA.bancoDemo.titular);
  const [bankRut, setBankRut] = useState(NEGOCIO_LUMICA.bancoDemo.rut);
  const [bankCorreo, setBankCorreo] = useState(NEGOCIO_LUMICA.bancoDemo.correo);

  const [toast, setToast] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  useEffect(() => {
    const sync = () => setStore(loadDemoState());
    sync();
    window.addEventListener("lumica-store-updated", sync);
    return () => window.removeEventListener("lumica-store-updated", sync);
  }, []);

  // Control real de Sesión Única entre pestañas: si se abre otra sesión admin, esta se cierra sola
  useEffect(() => {
    if (!authenticated || !mySessionId) return;
    const handleStorage = (e: StorageEvent) => {
      if (e.key === ADMIN_SESSION_STORAGE_KEY && e.newValue && e.newValue !== mySessionId) {
        const latest = loadDemoState();
        if (latest.adminSecurity.singleSessionOnly) {
          setAuthenticated(false);
          setMySessionId(null);
          setSessionKickedMsg(
            "Se inició sesión como administrador en otra pestaña o dispositivo. Por seguridad, esta sesión se cerró automáticamente (solo 1 sesión activa)."
          );
        }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [authenticated, mySessionId]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3400);
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (verifyAdminCredentials(email, password)) {
      const { sessionId, state } = startSingleAdminSession();
      setStore(state);
      setMySessionId(sessionId);
      setLoggedInHelper(null);
      setAuthenticated(true);
      setLoginError(null);
      setSessionKickedMsg(null);
      return;
    }

    // Si es un ayudante/especialista del equipo, entra directo a su panel restringido (solo su horario y citas)
    const helper = verifyHelperCredentials(email, password);
    if (helper) {
      setLoggedInHelper(helper);
      setAuthenticated(false);
      setLoginError(null);
      setSessionKickedMsg(null);
      return;
    }

    const current = loadDemoState();
    const hint = current.adminSecurity.lastPasswordChange
      ? "Credenciales inválidas. Revisa tu correo y contraseña (Admin o Ayudante)."
      : "Credenciales inválidas. Admin demo: admin@lumicabeauty.cl / lumica2026 (o el correo y contraseña de un ayudante creado en Equipo).";
    setLoginError(hint);
  }

  function handleLogout() {
    setAuthenticated(false);
    setLoggedInHelper(null);
    setMySessionId(null);
  }

  const todayISO = useMemo(() => formatLocalDateISO(new Date()), []);
  const tomorrowISO = useMemo(() => formatLocalDateISO(addDays(new Date(), 1)), []);
  const allServicios = store?.servicios ?? SERVICIOS_LUMICA;

  const kpis = useMemo(() => {
    const citas = store?.citas ?? [];
    const ingresosCompletados = citas
      .filter((c) => c.estado === "completada")
      .reduce((acc, c) => acc + c.precio_cobrado, 0);
    const ingresosProyectados = citas
      .filter((c) => c.estado === "confirmada" || c.estado === "pendiente")
      .reduce((acc, c) => acc + c.precio_cobrado, 0);
    const citasHoy = citas.filter(
      (c) => c.fecha_local === todayISO && c.estado !== "cancelada"
    ).length;
    const total = Math.max(1, citas.length);
    const inasistencias = citas.filter(
      (c) => c.estado === "no_show" || c.estado === "cancelada"
    ).length;
    const tasaInasistencia = Math.round((inasistencias / total) * 100);

    return {
      ingresosCompletados,
      ingresosProyectados,
      citasHoy,
      totalCitas: citas.length,
      tasaInasistencia,
    };
  }, [store, todayISO]);

  const citasHoyActivas = useMemo(() => {
    const citas = store?.citas ?? [];
    return citas
      .filter((c) => c.fecha_local === todayISO && c.estado !== "cancelada")
      .sort((a, b) => a.hora_inicio_local.localeCompare(b.hora_inicio_local));
  }, [store, todayISO]);

  const proximasPorAtenderCount = useMemo(() => {
    const citas = store?.citas ?? [];
    return citas.filter(
      (c) =>
        c.fecha_local >= todayISO &&
        (c.estado === "pendiente" || c.estado === "confirmada")
    ).length;
  }, [store, todayISO]);

  const citasManana = useMemo(() => {
    const citas = store?.citas ?? [];
    return citas
      .filter((c) => c.fecha_local === tomorrowISO && c.estado !== "cancelada")
      .sort((a, b) => a.hora_inicio_local.localeCompare(b.hora_inicio_local));
  }, [store, tomorrowISO]);

  // =================== PANEL RESTRINGIDO DE AYUDANTE ===================
  if (loggedInHelper && store) {
    return (
      <HelperDashboard
        helper={loggedInHelper}
        store={store}
        onUpdate={setStore}
        onLogout={handleLogout}
      />
    );
  }

  // =================== LOGIN GATE ===================
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-lumica-hero flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl bg-white border border-lumica-100 shadow-2xl shadow-lumica-500/10 p-7 sm:p-9">
          <div className="flex flex-col items-center text-center">
            <LumicaCrest size="lg" />
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-lumica-50 border border-lumica-200 px-3 py-1 text-[11px] font-semibold text-lumica-600">
              <Lock className="w-3 h-3" /> Acceso protegido · RLS activo
            </span>
            <h1 className="mt-3 font-serif text-2xl sm:text-3xl font-bold text-ink">
              Panel Administrativo
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-ink-muted">
              {NEGOCIO_LUMICA.nombreConEmoji} · Agenda, Portada, Equipo y Excel
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Correo admin</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Contraseña</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-gray-200 focus:border-lumica-400 outline-none px-3.5 py-2.5 text-sm"
              />
            </div>

            {sessionKickedMsg && (
              <p className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 font-medium">
                {sessionKickedMsg}
              </p>
            )}
            {loginError && <p className="text-xs text-rose-600 font-medium">{loginError}</p>}

            <button
              type="submit"
              className="w-full rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-semibold text-sm py-3.5 shadow-pink transition-all"
            >
              Ingresar al panel
            </button>
          </form>

          <div className="mt-5 rounded-xl bg-gray-50 border border-gray-100 p-3.5 text-[11px] text-ink-muted">
            <p className="font-semibold text-ink">Credenciales de demostración prellenadas:</p>
            <p className="mt-0.5 font-mono">admin@lumicabeauty.cl · lumica2026</p>
          </div>

          <div className="mt-5 flex justify-center">
            <BackButton href="/" label="Volver a la portada pública" forceHome />
          </div>
        </div>
      </div>
    );
  }

  // ==================== HANDLERS ====================
  function selectTab(tab: AdminTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  function handleStatusChange(citaId: string, newStatus: EstadoCita) {
    setStore(updateCitaStatus(citaId, newStatus));
    showToast(`Estado actualizado a "${newStatus}".`);
  }

  function handleCompleteAllToday() {
    if (!store) return;
    const next: DemoStoreState = {
      ...store,
      citas: store.citas.map((c) =>
        c.fecha_local === todayISO && (c.estado === "pendiente" || c.estado === "confirmada")
          ? { ...c, estado: "completada" }
          : c
      ),
    };
    saveDemoState(next);
    setStore(next);
    showToast("Todas las citas de hoy fueron marcadas como completadas.");
  }

  function handleArchiveCompleted() {
    if (!store) return;
    const count = store.citas.filter(
      (c) => c.estado === "completada" && !c.archivada_agenda
    ).length;
    if (count === 0) return;
    setConfirmDialog({
      title: `¿Limpiar ${count} ${count === 1 ? "cita completada" : "citas completadas"}?`,
      message:
        "Las citas completadas saldrán de la lista de Agenda para mantenerla ordenada, pero seguirán guardadas en tus Estadísticas mensuales y reportes Excel (puedes verlas cuando quieras con 'Ver archivadas'). ¿Confirmas?",
      confirmLabel: "Sí, limpiar completadas",
      variant: "edit",
      onConfirm: () => {
        setStore(archiveCompletedCitas());
        showToast(
          `${count} ${count === 1 ? "cita completada archivada" : "citas completadas archivadas"}. Tus estadísticas siguen intactas.`
        );
      },
    });
  }

  function handlePurgeCanceladas() {
    if (!store) return;
    const count = store.citas.filter((c) => c.estado === "cancelada").length;
    if (count === 0) return;
    setConfirmDialog({
      title: `¿Eliminar ${count} ${count === 1 ? "cita cancelada" : "citas canceladas"}?`,
      message:
        "Se borrarán definitivamente las citas con estado 'Cancelada' para liberar espacio. Tus citas pendientes y confirmadas nunca se verán afectadas. ¿Estás seguro?",
      confirmLabel: "Sí, eliminar canceladas",
      variant: "danger",
      onConfirm: () => {
        setStore(purgeCitasByEstado("cancelada"));
        showToast(`${count} ${count === 1 ? "cita cancelada eliminada" : "citas canceladas eliminadas"}.`);
      },
    });
  }

  function handlePurgeNoShow() {
    if (!store) return;
    const count = store.citas.filter((c) => c.estado === "no_show").length;
    if (count === 0) return;
    setConfirmDialog({
      title: `¿Eliminar ${count} ${count === 1 ? "registro de No asistió" : "registros de No asistió"}?`,
      message:
        "Se borrarán definitivamente las citas marcadas como 'No asistió' de la agenda. Tus citas pendientes y confirmadas no se tocan. ¿Estás seguro?",
      confirmLabel: "Sí, eliminar No asistió",
      variant: "danger",
      onConfirm: () => {
        setStore(purgeCitasByEstado("no_show"));
        showToast(
          `${count} ${count === 1 ? "registro eliminado" : "registros eliminados"} de la agenda.`
        );
      },
    });
  }

  function handleCleanSingleCita(cita: Cita) {
    if (cita.estado === "pendiente" || cita.estado === "confirmada") return;
    const isCompletada = cita.estado === "completada";
    setConfirmDialog({
      title: isCompletada
        ? `¿Archivar la cita completada de ${cita.cliente_nombre}?`
        : `¿Eliminar la cita de ${cita.cliente_nombre}?`,
      message: isCompletada
        ? `Saldrá de la vista principal de Agenda (${formatChileanDate(cita.fecha_local)} · ${cita.hora_inicio_local} hrs), pero seguirá sumando en tus Estadísticas y reportes Excel. ¿Confirmas?`
        : `Se eliminará definitivamente esta cita (${cita.estado === "no_show" ? "No asistió" : "Cancelada"}) del ${formatChileanDate(cita.fecha_local)}. ¿Estás seguro?`,
      confirmLabel: isCompletada ? "Sí, archivar" : "Sí, eliminar",
      variant: isCompletada ? "edit" : "danger",
      onConfirm: () => {
        setStore(cleanSingleHistoryCita(cita.id));
        showToast(
          isCompletada
            ? `Cita de ${cita.cliente_nombre} archivada (sigue en Estadísticas).`
            : `Cita de ${cita.cliente_nombre} eliminada.`
        );
      },
    });
  }

  function openCancelModal(cita: Cita) {
    setCancelTarget(cita);
    setCancelMotivo("Imprevisto en el estudio — con gusto reagendamos tu hora.");
  }

  function confirmCancelWithWhatsApp() {
    if (!cancelTarget) return;
    const srvName =
      allServicios.find((s) => s.id === cancelTarget.servicio_id)?.nombre ?? "Servicio";
    const next = cancelCitaWithNotification(cancelTarget.id, cancelMotivo);
    setStore(next);
    const waLink = buildWhatsAppCancellationLink(cancelTarget, srvName, cancelMotivo);
    setCanceledReceipt({
      cita: cancelTarget,
      servicioNombre: srvName,
      motivo: cancelMotivo,
      waLink,
    });
    setCancelTarget(null);
    showToast("Cita cancelada para ti y la clienta. Lista para avisar por WhatsApp.");
  }

  function handleSimulateMetaSend(citaId: string) {
    setStore(markReminderSent(citaId));
    showToast("Recordatorio enviado por el Bot WhatsApp (Demo).");
  }

  function openCreateService() {
    setEditingServiceId(null);
    setSrvNombre("");
    setSrvCategoria("Pestañas");
    setSrvPrecio("22000");
    setSrvDuracion("60");
    setSrvDesc("");
    setSrvImagenUrl(defaultImageForCategory("Pestañas"));
    setSrvMostrarIncluye(true);
    setSrvIncluyeItems([
      "Atención personalizada en estudio",
      "Insumos profesionales certificados",
    ]);
    setSrvRecomendado(false);
    setShowServiceForm(true);
  }

  function openEditService(s: Servicio) {
    setEditingServiceId(s.id);
    setSrvNombre(s.nombre);
    setSrvCategoria(s.categoria);
    setSrvPrecio(String(s.precio));
    setSrvDuracion(String(s.duracion_min));
    setSrvDesc(s.descripcionCompleta || s.descripcionCorta);
    setSrvImagenUrl(s.imagen_url || defaultImageForCategory(s.categoria));
    setSrvMostrarIncluye(s.mostrarIncluye !== false);
    setSrvIncluyeItems(s.incluye && s.incluye.length > 0 ? [...s.incluye] : [""]);
    setSrvRecomendado(Boolean(s.recomendado));
    setShowServiceForm(true);
  }

  function handleUpdateIncluyeItem(index: number, value: string) {
    setSrvIncluyeItems((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  }

  function handleAddIncluyeItem() {
    setSrvIncluyeItems((prev) => [...prev, ""]);
  }

  function handleRemoveIncluyeItem(index: number) {
    setSrvIncluyeItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleServicePhotoUpload(file: File | undefined) {
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720, 0.8);
      setSrvImagenUrl(dataUrl);
      showToast("Foto del servicio cargada.");
    } catch {
      showToast("No pudimos procesar esa imagen. Prueba con JPG o PNG.");
    }
  }

  function handleSaveService(e: React.FormEvent) {
    e.preventDefault();
    if (!srvNombre.trim()) return;
    const precioNum = Number(srvPrecio) || 0;
    const duracionNum = Number(srvDuracion) || 30;
    const finalImg = srvImagenUrl.trim() || defaultImageForCategory(srvCategoria);
    const fullDesc = srvDesc.trim() || "Servicio profesional Lumica Beauty.";
    const cleanIncluye = srvIncluyeItems.map((i) => i.trim()).filter(Boolean);

    if (editingServiceId) {
      const targetId = editingServiceId;
      const cleanName = srvNombre.trim();
      setConfirmDialog({
        title: "¿Guardar edición del servicio?",
        message: `¿Estás seguro de que quieres editar "${cleanName}" (${formatCLP(
          precioNum
        )} · ${duracionNum} min · ${srvCategoria})? Confirma, ¿sí o no?`,
        variant: "edit",
        confirmLabel: "Sí, guardar cambios",
        onConfirm: () => {
          setStore(
            updateServicio(targetId, {
              nombre: cleanName,
              categoria: srvCategoria,
              precio: precioNum,
              duracion_min: duracionNum,
              descripcionCorta: truncateText(fullDesc, 95),
              descripcionCompleta: fullDesc,
              incluye: cleanIncluye,
              mostrarIncluye: srvMostrarIncluye,
              imagen_url: finalImg,
              recomendado: srvRecomendado,
            })
          );
          showToast(`Servicio "${cleanName}" actualizado.`);
          setShowServiceForm(false);
          setEditingServiceId(null);
        },
      });
    } else {
      setStore(
        addServicio({
          nombre: srvNombre.trim(),
          categoria: srvCategoria,
          precio: precioNum,
          duracion_min: duracionNum,
          descripcionCorta: truncateText(fullDesc, 95),
          descripcionCompleta: fullDesc,
          incluye: cleanIncluye,
          mostrarIncluye: srvMostrarIncluye,
          imagen_url: finalImg,
          recomendado: srvRecomendado,
        })
      );
      showToast(`Servicio "${srvNombre.trim()}" agregado.`);
      setShowServiceForm(false);
      setEditingServiceId(null);
    }
  }

  function handleBulkPriceAdjust(e: React.FormEvent) {
    e.preventDefault();
    const val = Number(bulkAmount);
    if (!val) return;
    const summary =
      bulkMode === "monto"
        ? `${val > 0 ? "+" : ""}${formatCLP(val)}`
        : `${val > 0 ? "+" : ""}${val}%`;
    setConfirmDialog({
      title: "¿Ajustar todos los precios?",
      message: `¿Estás seguro de que quieres modificar el precio de todos los servicios en ${summary}? Confirma, ¿sí o no?`,
      variant: "edit",
      confirmLabel: "Sí, aplicar a todos",
      onConfirm: () => {
        setStore(adjustAllServicePrices(bulkMode, val));
        showToast(`Precios ajustados en ${summary}.`);
        setShowBulkPrices(false);
      },
    });
  }

  function openCreateProf() {
    setEditingProfId(null);
    setProfNombre("");
    setProfRol("Ayudante / Manicurista");
    setProfTitulo("");
    setProfExperiencia("");
    setProfInstagram("");
    setProfCorreo("");
    setProfPassword("ayudante123");
    setProfBio("");
    setProfFoto("");
    setProfSpecs(["Manicure", "Esmaltado permanente"]);
    setProfCustomSpec("");
    setProfActivo(true);
    setShowAddProfForm(true);
  }

  function openEditProf(p: Profesional) {
    setEditingProfId(p.id);
    setProfNombre(p.nombre);
    setProfRol(p.rol);
    setProfTitulo(p.titulo ?? "");
    setProfExperiencia(p.experiencia ?? "");
    setProfInstagram(
      p.instagramUrl !== undefined
        ? p.instagramUrl
        : p.id === NEGOCIO_LUMICA.especialista.id
        ? NEGOCIO_LUMICA.instagramUrl
        : ""
    );
    setProfCorreo(p.correoAcceso ?? "");
    setProfPassword(p.passwordAcceso ?? "ayudante123");
    setProfBio(p.bio);
    setProfFoto(p.fotoUrl ?? "");
    setProfSpecs(p.especialidades);
    setProfCustomSpec("");
    setProfActivo(p.activo);
    setShowAddProfForm(true);
  }

  function handleAddCustomProfSpec() {
    const clean = profCustomSpec.trim();
    if (!clean) return;
    setProfSpecs((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setProfCustomSpec("");
  }

  function handleSaveTeamHeading(e: React.FormEvent) {
    e.preventDefault();
    setConfirmDialog({
      title: "¿Guardar encabezado de Equipo?",
      message:
        "¿Estás seguro de que quieres actualizar el título de la sección Equipo visible en la portada? Confirma, ¿sí o no?",
      variant: "edit",
      confirmLabel: "Sí, guardar cambios",
      onConfirm: () => {
        setStore(
          updateSiteContent({
            equipoEyebrow: teamEyebrowInput.trim(),
            equipoTitulo: teamTitleInput.trim(),
          })
        );
        setEditingTeamHeading(false);
        showToast("Encabezado de la sección Equipo actualizado en la portada.");
      },
    });
  }

  async function handleProfPhotoUpload(
    file: File | undefined,
    directProfId?: string
  ) {
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 640, 0.82);
      if (directProfId) {
        setStore(updateProfesional(directProfId, { fotoUrl: dataUrl }));
        showToast("Foto actualizada en la portada y equipo.");
      } else {
        setProfFoto(dataUrl);
        showToast("Foto lista para guardar.");
      }
    } catch {
      showToast("No se pudo leer la imagen.");
    }
  }

  function handleSaveProfesional(e: React.FormEvent) {
    e.preventDefault();
    if (!profNombre.trim()) return;
    if (editingProfId) {
      const targetId = editingProfId;
      const cleanName = profNombre.trim();
      setConfirmDialog({
        title: "¿Guardar cambios del perfil?",
        message: `¿Estás seguro de que quieres editar los datos de "${cleanName}"? Confirma, ¿sí o no?`,
        variant: "edit",
        confirmLabel: "Sí, guardar cambios",
        onConfirm: () => {
          setStore(
            updateProfesional(targetId, {
              nombre: cleanName,
              nombreCorto: cleanName.split(/\s+/)[0]?.toUpperCase() || "EQUIPO",
              rol: profRol.trim() || "Especialista",
              titulo: profTitulo.trim() || undefined,
              experiencia: profExperiencia.trim(),
              instagramUrl: profInstagram.trim(),
              correoAcceso: profCorreo.trim() || undefined,
              passwordAcceso: profPassword.trim() || "ayudante123",
              bio: profBio.trim() || "Especialista de Lumica Beauty.",
              fotoUrl: profFoto || undefined,
              especialidades: profSpecs.length > 0 ? profSpecs : ["Atención en estudio"],
              activo: profActivo,
            })
          );
          showToast(`Perfil de "${cleanName}" actualizado en la portada.`);
          setShowAddProfForm(false);
          setEditingProfId(null);
        },
      });
    } else {
      setStore(
        addProfesional({
          nombre: profNombre,
          rol: profRol,
          titulo: profTitulo,
          experiencia: profExperiencia,
          instagramUrl: profInstagram,
          especialidades: profSpecs,
          correoAcceso: profCorreo,
          passwordAcceso: profPassword,
          bio: profBio,
          fotoUrl: profFoto || undefined,
          activo: profActivo,
        })
      );
      showToast(
        `Ayudante "${profNombre.trim()}" agregada. Puede ingresar en /admin con su correo y contraseña.`
      );
      setShowAddProfForm(false);
      setEditingProfId(null);
    }
  }

  function toggleProfSpec(spec: string) {
    setProfSpecs((prev) =>
      prev.includes(spec) ? prev.filter((item) => item !== spec) : [...prev, spec]
    );
  }

  function handleCreateCupon(e: React.FormEvent) {
    e.preventDefault();
    if (!cupCodigo.trim() || !cupTitulo.trim()) return;
    const target = cupAsignadoA === "otra" ? cupCustomClient.trim() || "todas" : cupAsignadoA;
    setStore(
      addCuponAdmin({
        codigo: cupCodigo,
        titulo: cupTitulo,
        descripcion: cupDesc || "Descuento especial Lumica Beauty.",
        tipo: cupTipo,
        valor: Number(cupValor) || 10,
        asignadoA: target,
        diasVigencia: Math.max(1, Number(cupDiasVigencia) || 15),
        maxUsos: Math.max(1, Number(cupMaxUsos) || (target === "todas" ? 10 : 1)),
      })
    );
    setCupCodigo("");
    setCupTitulo("");
    setCupDesc("");
    setShowAddCuponForm(false);
    showToast(`Cupón ${cupCodigo.toUpperCase()} creado.`);
  }

  function handleToggleHorario(diaSemana: number) {
    if (!store) return;
    const nextHorarios = store.horarios.map((h) =>
      h.dia_semana === diaSemana ? { ...h, activo: !h.activo } : h
    );
    const next = { ...store, horarios: nextHorarios };
    saveDemoState(next);
    setStore(next);
    showToast("Horario actualizado.");
  }

  function commitBlock(params: {
    isoDate: string;
    diaCompleto: boolean;
    horaInicio: string;
    horaFin: string;
    motivo: string;
    cancelAffectedCitas?: Cita[];
  }) {
    let current = loadDemoState();
    const notificationsCreated: Array<{ cita: Cita; servicioNombre: string; waLink: string }> = [];

    if (params.cancelAffectedCitas && params.cancelAffectedCitas.length > 0) {
      const motivoFinal =
        params.motivo.trim() ||
        "Por motivo de fuerza mayor el estudio no podrá atender en ese horario. Con gusto te ayudamos a reagendar.";
      for (const cita of params.cancelAffectedCitas) {
        current = cancelCitaWithNotification(cita.id, motivoFinal);
        const srvName =
          current.servicios.find((s) => s.id === cita.servicio_id)?.nombre ?? "Servicio";
        notificationsCreated.push({
          cita,
          servicioNombre: srvName,
          waLink: buildWhatsAppCancellationLink(cita, srvName, motivoFinal),
        });
      }
      setBatchCanceledList(notificationsCreated);
    }

    const newBloqueo = {
      id: `b-${Date.now()}`,
      negocio_id: NEGOCIO_LUMICA.id,
      fecha_local: params.isoDate,
      hora_inicio: params.horaInicio,
      hora_fin: params.horaFin,
      diaCompleto: params.diaCompleto,
      motivo: params.motivo.trim(),
    };

    const next = { ...current, bloqueos: [newBloqueo, ...current.bloqueos] };
    saveDemoState(next);
    setStore(next);
    setBlockMotivo("");
    setPendingBlockConflict(null);

    const fechaCl = formatChileanDate(params.isoDate);
    showToast(
      notificationsCreated.length > 0
        ? `Bloqueo guardado (${fechaCl}) y ${notificationsCreated.length} reserva(s) cancelada(s). Listas para avisar por WhatsApp.`
        : params.diaCompleto
        ? `Día completo bloqueado: ${fechaCl}.`
        : `Bloqueo horario agregado: ${fechaCl} (${params.horaInicio} - ${params.horaFin} hrs).`
    );
  }

  function handleAddBloqueo(e: React.FormEvent) {
    e.preventDefault();
    if (!store) return;
    const dd = String(Math.min(31, Math.max(1, Number(blockDia) || 1))).padStart(2, "0");
    const mm = String(Math.min(12, Math.max(1, Number(blockMes) || 1))).padStart(2, "0");
    const yyyy = String(Number(blockAnio) || new Date().getFullYear());
    const isoDate = `${yyyy}-${mm}-${dd}`;
    const esCompleto = blockMode === "dia_completo";
    const horaInicio = esCompleto ? "00:00" : blockStart;
    const horaFin = esCompleto ? "23:59" : blockEnd;

    // Detectar si existen clientas con reserva activa ese día / rango horario
    const bStartMin = timeToMinutes(horaInicio);
    const bEndMin = timeToMinutes(horaFin);
    const affectedCitas = store.citas.filter((c) => {
      if (c.fecha_local !== isoDate) return false;
      if (c.estado !== "pendiente" && c.estado !== "confirmada") return false;
      if (esCompleto) return true;
      const cs = timeToMinutes(c.hora_inicio_local);
      const ce = timeToMinutes(c.hora_fin_local);
      return bStartMin < ce && bEndMin > cs;
    });

    if (affectedCitas.length > 0) {
      setPendingBlockConflict({
        isoDate,
        diaCompleto: esCompleto,
        horaInicio,
        horaFin,
        motivo: blockMotivo.trim(),
        affectedCitas,
      });
      return;
    }

    commitBlock({
      isoDate,
      diaCompleto: esCompleto,
      horaInicio,
      horaFin,
      motivo: blockMotivo.trim(),
    });
  }

  function handleRemoveBloqueo(id: string) {
    if (!store) return;
    setConfirmDialog({
      title: "¿Eliminar bloqueo horario?",
      message: "¿Estás seguro de que quieres eliminar este bloqueo manual? Confirma, ¿sí o no?",
      variant: "danger",
      confirmLabel: "Sí, eliminar",
      onConfirm: () => {
        const current = loadDemoState();
        const next = { ...current, bloqueos: current.bloqueos.filter((b) => b.id !== id) };
        saveDemoState(next);
        setStore(next);
        showToast("Bloqueo eliminado.");
      },
    });
  }

  const sidebarItems: Array<{
    id: AdminTab;
    label: string;
    badge?: string | number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "agenda", label: "Agenda & Citas", badge: proximasPorAtenderCount, icon: CalendarDays },
    {
      id: "horarios",
      label: "Horarios & Bloqueos",
      badge: store?.bloqueos.length ? `${store.bloqueos.length}` : undefined,
      icon: Clock,
    },
    { id: "servicios", label: "Servicios", badge: allServicios.length, icon: Scissors },
    {
      id: "clientas",
      label: "Clientas & Regalos",
      badge: store?.clientes.length ?? 4,
      icon: Users,
    },
    { id: "portada", label: "Editar Portada", icon: LayoutTemplate },
    {
      id: "equipo",
      label: "Equipo / Ayudantes",
      badge: store?.profesionales.length ?? 1,
      icon: UserPlus,
    },
    { id: "cupones", label: "Cupones", badge: store?.cuponesAdmin.length ?? 0, icon: Tag },
    {
      id: "puntos",
      label: "Puntos & Premios",
      badge: store?.premiosPuntos.length ?? 3,
      icon: Award,
    },
    {
      id: "giftcards",
      label: "Giftcards & Correo",
      badge: store?.giftcards.length ?? 0,
      icon: Gift,
    },
    { id: "manana", label: "Bot WhatsApp", icon: MessageCircle },
    { id: "estadisticas", label: "Estadísticas & Excel", icon: BarChart3 },
    { id: "seguridad", label: "Seguridad & Contraseña", icon: ShieldCheck },
    { id: "arquitectura", label: "Info Técnica (Demo)", icon: Database },
  ];

  const activeNavObj = sidebarItems.find((i) => i.id === activeTab) ?? sidebarItems[0];

  return (
    <div className="min-h-screen bg-[#F8F9FB] pb-16 overflow-x-clip">
      {/* Top Admin Header (idéntico al estilo limpio de /mi-cuenta) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100 print:hidden">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <Link href="/" className="flex items-center shrink-0" aria-label="Volver a Lumica Beauty">
              <LumicaCrest size="sm" />
            </Link>
            <span className="border-l border-gray-200 pl-2.5 text-[11px] sm:text-xs text-lumica-600 font-semibold whitespace-nowrap">
              Panel Admin
            </span>
          </div>

          <div className="flex items-center gap-2 whitespace-nowrap">
            <Link
              href="/reservar"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-semibold px-3.5 py-2 shadow-pink"
            >
              <Plus className="w-3.5 h-3.5" /> Nueva reserva
            </Link>
            <button
              type="button"
              onClick={() =>
                setConfirmDialog({
                  title: "¿Restaurar datos demo?",
                  message:
                    "¿Estás seguro de que quieres reiniciar todos los cambios de prueba a los valores originales? Confirma, ¿sí o no?",
                  variant: "danger",
                  confirmLabel: "Sí, restaurar",
                  onConfirm: () => {
                    setStore(resetDemoState());
                    showToast("Datos demo restaurados.");
                  },
                })
              }
              className="inline-flex items-center gap-1 rounded-xl border border-gray-200 hover:border-lumica-300 text-ink-muted text-xs font-medium px-2.5 sm:px-3 py-2"
              title="Restaurar datos demo"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-xl border border-gray-200 hover:bg-rose-50 hover:text-rose-600 text-ink-muted text-xs font-medium px-2.5 sm:px-3 py-2"
            >
              <LogOut className="w-3.5 h-3.5" /> Salir
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl bg-ink text-white text-xs sm:text-sm font-medium px-5 py-3 shadow-xl flex items-center gap-2 print:hidden">
          <CheckCircle2 className="w-4 h-4 text-lumica-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* ==================== LAYOUT LATERAL IGUAL A /mi-cuenta ==================== */}
      <div className="max-w-6xl mx-auto px-3 sm:px-6 pt-5 sm:pt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* MENÚ DESPLEGABLE MÓVIL (1 toque para abrir todas las opciones en celular sin deslizar) */}
        <div className="lg:hidden space-y-3 print:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="w-full rounded-2xl bg-giftcard-gradient p-4 text-white shadow-pink flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 text-left">
              <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Menu className="w-5 h-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                  MENÚ ADMIN · TOCA PARA CAMBIAR
                </p>
                <p className="font-bold text-base leading-tight">{activeNavObj.label}</p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 shrink-0 transition-transform ${
                mobileMenuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {mobileMenuOpen && (
            <div className="rounded-2xl bg-white border border-lumica-200 p-3 shadow-xl grid grid-cols-2 gap-2">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`rounded-xl px-3 py-3 text-left flex items-center gap-2 text-xs font-bold transition-all ${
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
          )}
        </div>

        {/* BARRA LATERAL IZQUIERDA (Desktop: igual a /mi-cuenta con tarjeta rosada + menú vertical) */}
        <aside className="hidden lg:block lg:col-span-3 space-y-4 lg:sticky lg:top-24 print:hidden">
          <div className="rounded-3xl bg-giftcard-gradient p-5 text-white shadow-pink">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/80">
              ADMINISTRACIÓN · LUMICA
            </p>
            <p className="mt-1 font-serif text-xl font-bold">
              {NEGOCIO_LUMICA.especialista.nombre}
            </p>
            <p className="text-xs text-white/85 truncate">admin@lumicabeauty.cl</p>
            <div className="mt-4 pt-3 border-t border-white/25 flex items-baseline justify-between">
              <span className="text-xs text-white/90">Citas hoy</span>
              <span className="font-serif text-2xl font-bold">{kpis.citasHoy}</span>
            </div>
          </div>

          <nav className="rounded-2xl bg-white border border-gray-200/80 p-2 shadow-xs space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-left transition-all ${
                    active
                      ? "bg-lumica-500 text-white shadow-sm"
                      : "text-ink-muted hover:bg-lumica-50 hover:text-lumica-600"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                        active ? "bg-white/25 text-white" : "bg-lumica-50 text-lumica-600"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <Link
            href="/mi-cuenta"
            className="block rounded-2xl bg-white border border-gray-200/80 hover:border-lumica-300 p-3.5 text-center text-xs font-semibold text-ink-muted hover:text-lumica-600 transition-colors"
          >
            Ver Portal Clienta (/mi-cuenta) →
          </Link>
        </aside>

        {/* COLUMNA DERECHA PRINCIPAL */}
        <main className="lg:col-span-9 space-y-6">
          {/* TARJETA SUPERIOR: RESUMEN Y ESTADÍSTICAS DE HOY (en el lugar del reservador rápido de /mi-cuenta) */}
          <section className="rounded-2xl bg-white border border-gray-200/80 p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                  RESUMEN DEL DÍA · {formatFriendlyDate(todayISO).toUpperCase()}
                </p>
                <h1 className="mt-0.5 font-serif text-xl sm:text-2xl font-bold text-ink">
                  Estado de tu estudio hoy
                </h1>
              </div>
              <button
                type="button"
                onClick={() => selectTab("estadisticas")}
                className="text-xs font-semibold text-lumica-600 hover:underline self-start sm:self-auto print:hidden"
              >
                Ver Excel y reportes →
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-3.5 sm:p-4">
                <div className="flex items-center justify-between text-[11px] text-emerald-800 font-medium">
                  <span>Ingresos completos</span>
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-emerald-700">
                  {formatCLP(kpis.ingresosCompletados)}
                </p>
              </div>

              <div className="rounded-2xl bg-lumica-50 border border-lumica-200/80 p-3.5 sm:p-4">
                <div className="flex items-center justify-between text-[11px] text-lumica-700 font-medium">
                  <span>Proyectados</span>
                  <Sparkles className="w-3.5 h-3.5 text-lumica-500" />
                </div>
                <p className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-lumica-600">
                  {formatCLP(kpis.ingresosProyectados)}
                </p>
              </div>

              <div className="rounded-2xl bg-gray-50 border border-gray-200/80 p-3.5 sm:p-4">
                <div className="flex items-center justify-between text-[11px] text-ink-muted font-medium">
                  <span>Citas de hoy</span>
                  <CalendarDays className="w-3.5 h-3.5 text-indigo-500" />
                </div>
                <p className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-ink">
                  {kpis.citasHoy}
                </p>
              </div>

              <div className="rounded-2xl bg-gray-50 border border-gray-200/80 p-3.5 sm:p-4">
                <div className="flex items-center justify-between text-[11px] text-ink-muted font-medium">
                  <span>No-show / Cancel.</span>
                  <Users className="w-3.5 h-3.5 text-amber-500" />
                </div>
                <p className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-ink">
                  {kpis.tasaInasistencia}%
                </p>
              </div>
            </div>
          </section>

          {/* BANNER DE AVISOS POR WHATSAPP TRAS BLOQUEAR UN DÍA CON CITAS */}
          {batchCanceledList.length > 0 && (
            <div className="rounded-2xl bg-amber-50 border border-amber-300 p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                    Clientas afectadas por el bloqueo ({batchCanceledList.length})
                  </p>
                  <p className="text-xs text-amber-900 mt-0.5">
                    Sus reservas ya fueron canceladas en el sistema y en su Mi Cuenta. Toca cada
                    botón para avisarles por WhatsApp en 1 clic:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBatchCanceledList([])}
                  className="text-xs font-bold text-amber-800 hover:underline shrink-0"
                >
                  Cerrar
                </button>
              </div>
              <div className="space-y-2">
                {batchCanceledList.map((item) => (
                  <div
                    key={item.cita.id}
                    className="rounded-xl bg-white border border-amber-200 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-ink">
                        {item.cita.cliente_nombre} · {item.cita.hora_inicio_local} hrs (
                        {formatChileanDate(item.cita.fecha_local)})
                      </p>
                      <p className="text-ink-muted">
                        {item.servicioNombre} · {item.cita.cliente_telefono}
                      </p>
                    </div>
                    <a
                      href={item.waLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-4 py-2 shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Notificar por WhatsApp
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* BANNER POST-CANCELACIÓN CON WHATSAPP */}
          {canceledReceipt && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-rose-700">
                  Cita cancelada en /admin y en Mi Cuenta de la clienta
                </p>
                <p className="text-sm font-semibold text-ink">
                  {canceledReceipt.cita.cliente_nombre} — {canceledReceipt.servicioNombre} (
                  {canceledReceipt.cita.fecha_local} {canceledReceipt.cita.hora_inicio_local} hrs)
                </p>
                <p className="text-xs text-ink-muted whitespace-pre-line bg-white/80 rounded-xl p-3 border border-rose-100 mt-2">
                  {buildCancellationNoticeText(
                    canceledReceipt.cita,
                    canceledReceipt.servicioNombre,
                    canceledReceipt.motivo
                  )}
                </p>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <a
                  href={canceledReceipt.waLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs sm:text-sm font-bold px-5 py-3 shadow-md"
                >
                  <MessageCircle className="w-4 h-4" />
                  Notificar cancelación por WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setCanceledReceipt(null)}
                  className="text-xs font-semibold text-ink-muted hover:text-ink"
                >
                  Cerrar aviso
                </button>
              </div>
            </div>
          )}

          {/* ================= 1. AGENDA & CITAS (CON SELECTOR DE AYUDANTES SOLO LECTURA) ================= */}
          {activeTab === "agenda" && store && (() => {
            const viewingHelper =
              agendaProfId !== NEGOCIO_LUMICA.especialista.id
                ? store.profesionales.find((p) => p.id === agendaProfId) ?? null
                : null;
            const filteredAgendaCitas = viewingHelper
              ? store.citas.filter(
                  (c) =>
                    c.profesional_id === viewingHelper.id ||
                    c.profesional_nombre.toLowerCase() === viewingHelper.nombre.toLowerCase()
                )
              : store.citas.filter(
                  (c) =>
                    !c.profesional_id ||
                    c.profesional_id === NEGOCIO_LUMICA.especialista.id ||
                    c.profesional_nombre.toLowerCase() ===
                      NEGOCIO_LUMICA.especialista.nombre.toLowerCase()
                );
            const agendaHorarios = viewingHelper?.horariosPropios ?? store.horarios;
            const agendaBloqueos = viewingHelper
              ? store.bloqueos.filter(
                  (b) => !b.profesional_id || b.profesional_id === viewingHelper.id
                )
              : store.bloqueos.filter((b) => !b.profesional_id);

            return (
              <div className="space-y-4">
                {/* Selector de profesional (si hay ayudantes, puedes ver sus atenciones de hoy/mañana en solo lectura) */}
                {store.profesionales.length > 1 && (
                  <div className="rounded-2xl bg-white border border-gray-200/80 p-3.5 shadow-xs space-y-2.5">
                    <p className="text-xs font-bold text-ink">Ver agenda de:</p>
                    <div className="flex flex-wrap gap-2">
                      {store.profesionales.map((p) => {
                        const isMe = p.id === NEGOCIO_LUMICA.especialista.id;
                        const active = agendaProfId === p.id;
                        const hoyCount = store.citas.filter(
                          (c) =>
                            c.fecha_local === todayISO &&
                            c.estado !== "cancelada" &&
                            (c.profesional_id === p.id ||
                              c.profesional_nombre.toLowerCase() === p.nombre.toLowerCase())
                        ).length;
                        const mananaCount = store.citas.filter(
                          (c) =>
                            c.fecha_local === tomorrowISO &&
                            c.estado !== "cancelada" &&
                            (c.profesional_id === p.id ||
                              c.profesional_nombre.toLowerCase() === p.nombre.toLowerCase())
                        ).length;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setAgendaProfId(p.id)}
                            className={`rounded-xl px-3.5 py-2 text-left border transition-all ${
                              active
                                ? "bg-lumica-500 border-lumica-500 text-white shadow-pink"
                                : "bg-gray-50 border-gray-200 text-ink hover:border-lumica-300"
                            }`}
                          >
                            <p className="text-xs font-bold leading-tight">
                              {isMe ? `Mi agenda (${p.nombre.split(" ")[0]})` : p.nombre}
                            </p>
                            <p
                              className={`text-[10px] mt-0.5 ${
                                active ? "text-white/90" : "text-ink-muted"
                              }`}
                            >
                              Hoy: {hoyCount} · Mañana: {mananaCount}
                              {!isMe ? " · Solo ver" : ""}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {viewingHelper && (
                  <div className="rounded-2xl bg-lumica-50/70 border border-lumica-200 p-4 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-ink">
                        Atenciones de {viewingHelper.nombre} (Solo lectura)
                      </p>
                      <p className="text-ink-muted">
                        Días activos:{" "}
                        {agendaHorarios
                          .filter((h) => h.activo)
                          .map((h) => `${h.nombreDia.slice(0, 3)} ${h.hora_inicio}-${h.hora_fin}`)
                          .join(" · ") || "Sin días activos"}
                      </p>
                    </div>
                    <span className="rounded-full bg-white border border-lumica-200 text-lumica-700 font-bold px-3 py-1">
                      Bloqueos propios: {store.bloqueos.filter((b) => b.profesional_id === viewingHelper.id).length}
                    </span>
                  </div>
                )}

                <AdminAgendaView
                  citas={filteredAgendaCitas}
                  servicios={allServicios}
                  horarios={agendaHorarios}
                  bloqueos={agendaBloqueos}
                  todayISO={todayISO}
                  readOnly={Boolean(viewingHelper)}
                  onStatusChange={handleStatusChange}
                  onCancelClick={openCancelModal}
                  onCompleteAllToday={handleCompleteAllToday}
                  onArchiveCompleted={handleArchiveCompleted}
                  onPurgeCanceladas={handlePurgeCanceladas}
                  onPurgeNoShow={handlePurgeNoShow}
                  onCleanSingleCita={handleCleanSingleCita}
                />
              </div>
            );
          })()}

          {/* ================= 1B. CLIENTAS, CORTESÍAS Y CUMPLEAÑOS ================= */}
          {activeTab === "clientas" && store && (
            <AdminClientsManager
              store={store}
              servicios={allServicios}
              onUpdate={setStore}
              onToast={showToast}
              onRequestConfirm={setConfirmDialog}
            />
          )}

          {/* ================= 1C. SEGURIDAD & CONTRASEÑA (LUCÍA ADMIN) ================= */}
          {activeTab === "seguridad" && store && (
            <AdminSecurityPanel
              store={store}
              currentSessionId={mySessionId}
              onSessionRotated={(newId, nextState) => {
                setMySessionId(newId);
                setStore(nextState);
              }}
              onUpdate={setStore}
              onToast={showToast}
              onRequestConfirm={setConfirmDialog}
            />
          )}

          {/* ================= 2. EDITAR PORTADA ================= */}
          {activeTab === "portada" && store && (
            <AdminSiteEditor
              store={store}
              onUpdate={setStore}
              onToast={showToast}
              onGoToTeam={() => selectTab("equipo")}
              onRequestConfirm={setConfirmDialog}
            />
          )}

          {/* ================= 3. SERVICIOS (MÓVIL-FRIENDLY) ================= */}
          {activeTab === "servicios" && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-bold text-ink">
                    Servicios ({allServicios.length})
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Toca un botón para agregar, ajustar precios o editar cualquier servicio.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openCreateService}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-4 py-2.5 shadow-pink"
                  >
                    <Plus className="w-4 h-4" /> Nuevo servicio
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBulkPrices((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-lumica-200 bg-lumica-50 text-lumica-700 text-xs font-bold px-3.5 py-2.5"
                  >
                    Subir precios en masa
                  </button>
                </div>
              </div>

              {showBulkPrices && (
                <form
                  onSubmit={handleBulkPriceAdjust}
                  className="rounded-2xl bg-lumica-50 border border-lumica-200 p-4 flex flex-wrap items-center gap-2.5"
                >
                  <select
                    value={bulkMode}
                    onChange={(e) => setBulkMode(e.target.value as "monto" | "porcentaje")}
                    className="rounded-xl border border-lumica-200 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="monto">$ CLP</option>
                    <option value="porcentaje">% Porcentaje</option>
                  </select>
                  <input
                    type="number"
                    value={bulkAmount}
                    onChange={(e) => setBulkAmount(e.target.value)}
                    className="w-28 rounded-xl border border-lumica-200 bg-white px-3 py-2 text-sm font-bold"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-ink text-white text-xs font-bold px-4 py-2.5"
                  >
                    Aplicar a todos
                  </button>
                </form>
              )}

              {showServiceForm && (
                <form
                  onSubmit={handleSaveService}
                  className="rounded-2xl bg-white border-2 border-lumica-300 p-5 shadow-soft space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg font-bold text-ink">
                      {editingServiceId ? "Editar servicio" : "Crear nuevo servicio"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowServiceForm(false)}
                      className="rounded-full p-1 hover:bg-gray-100 text-ink-muted"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-ink mb-1">Nombre *</label>
                      <input
                        type="text"
                        required
                        value={srvNombre}
                        onChange={(e) => setSrvNombre(e.target.value)}
                        placeholder="Ej: Retiro de esmalte + Hidratación"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Precio (CLP) *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        step={500}
                        value={srvPrecio}
                        onChange={(e) => setSrvPrecio(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-bold text-lumica-600 outline-none focus:border-lumica-400"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Tiempo (min) *</label>
                      <input
                        type="number"
                        required
                        min={15}
                        step={5}
                        value={srvDuracion}
                        onChange={(e) => setSrvDuracion(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-ink mb-1">Categoría</label>
                      <select
                        value={srvCategoria}
                        onChange={(e) => {
                          const nextCat = e.target.value as ServiceCategory;
                          setSrvCategoria(nextCat);
                          // Si aún usa una imagen preset, actualizamos automáticamente a la foto de la nueva categoría
                          if (
                            !srvImagenUrl ||
                            SERVICE_IMAGE_PRESETS.some((p) => p.url === srvImagenUrl)
                          ) {
                            setSrvImagenUrl(defaultImageForCategory(nextCat));
                          }
                        }}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                      >
                        {SERVICE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat === "Pestañas"
                              ? "Pestañas & Lifting"
                              : cat === "Cejas"
                              ? "Cejas (Diseño / Laminado)"
                              : cat === "Uñas"
                              ? "Uñas & Manicure"
                              : "Combos & Promociones"}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Cuadro grande de escritura para la Descripción */}
                    <div className="sm:col-span-2">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="font-semibold text-ink">
                          Descripción del servicio
                        </label>
                        <span className="text-[11px] text-ink-subtle">
                          {srvDesc.length} caracteres · En la tarjeta se muestra con “...” y completo al tocar “Leer completo”
                        </span>
                      </div>
                      <textarea
                        rows={5}
                        value={srvDesc}
                        onChange={(e) => setSrvDesc(e.target.value)}
                        placeholder="Escribe aquí todo el detalle del servicio, duración del efecto, cuidados o notas importantes..."
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-lumica-400 resize-y min-h-[120px]"
                      />
                    </div>

                    {/* Bloque editable y opcional: ¿Qué incluye este servicio? */}
                    <div className="sm:col-span-2 rounded-2xl bg-gray-50/80 border border-gray-200/80 p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-xs font-bold text-ink cursor-pointer">
                          <input
                            type="checkbox"
                            checked={srvMostrarIncluye}
                            onChange={(e) => setSrvMostrarIncluye(e.target.checked)}
                            className="accent-lumica-500 w-4 h-4"
                          />
                          Mostrar sección “¿Qué incluye este servicio?”
                        </label>
                        {srvMostrarIncluye && (
                          <button
                            type="button"
                            onClick={handleAddIncluyeItem}
                            className="inline-flex items-center gap-1 rounded-lg bg-white border border-lumica-200 hover:bg-lumica-50 text-lumica-600 text-[11px] font-bold px-2.5 py-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> Agregar punto
                          </button>
                        )}
                      </div>

                      {srvMostrarIncluye ? (
                        <div className="space-y-2">
                          {srvIncluyeItems.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <input
                                type="text"
                                value={item}
                                onChange={(e) => handleUpdateIncluyeItem(idx, e.target.value)}
                                placeholder={`Ej: Punto ${idx + 1} que incluye el servicio`}
                                className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs sm:text-sm outline-none focus:border-lumica-400"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveIncluyeItem(idx)}
                                aria-label="Quitar punto"
                                className="rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-500 p-2 shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          {srvIncluyeItems.length === 0 && (
                            <p className="text-[11px] text-ink-muted">
                              Sin puntos agregados. Toca “Agregar punto” o desmarca la casilla si no quieres mostrar esta sección.
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-ink-muted">
                          Esta sección permanecerá oculta para las clientas en este servicio.
                        </p>
                      )}
                    </div>

                    {/* Imagen del servicio editable */}
                    <div className="sm:col-span-2 rounded-2xl bg-lumica-50/60 border border-lumica-200/80 p-3.5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="w-24 h-16 rounded-xl overflow-hidden bg-white border border-lumica-200 shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={srvImagenUrl || defaultImageForCategory(srvCategoria)}
                            alt="Vista previa servicio"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <p className="font-bold text-ink text-xs">
                            Foto del servicio (visible en la portada)
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-3.5 py-2 cursor-pointer shadow-xs">
                              <Camera className="w-3.5 h-3.5" />
                              Subir foto propia
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleServicePhotoUpload(e.target.files?.[0])}
                              />
                            </label>
                            <span className="text-[11px] text-ink-muted">
                              o elige una foto del estudio:
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {SERVICE_IMAGE_PRESETS.map((preset) => {
                          const selected = srvImagenUrl === preset.url;
                          return (
                            <button
                              key={preset.url}
                              type="button"
                              onClick={() => setSrvImagenUrl(preset.url)}
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1 text-[11px] font-semibold transition-all ${
                                selected
                                  ? "bg-lumica-500 border-lumica-500 text-white shadow-xs"
                                  : "bg-white border-gray-200 text-ink-muted hover:border-lumica-300"
                              }`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={preset.url}
                                alt={preset.label}
                                className="w-5 h-5 rounded-md object-cover"
                              />
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={srvRecomendado}
                        onChange={(e) => setSrvRecomendado(e.target.checked)}
                      />
                      Destacar ★ Recomendado
                    </label>
                    <button
                      type="submit"
                      className="rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white px-5 py-2.5 text-xs font-bold shadow-pink"
                    >
                      {editingServiceId ? "Guardar cambios" : "Crear servicio"}
                    </button>
                  </div>
                </form>
              )}

              {/* Tarjetas de servicios táctiles (súper claras en celular y PC) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {allServicios.map((s) => (
                  <div
                    key={s.id}
                    className={`rounded-2xl bg-white border p-4 flex flex-col justify-between gap-3 ${
                      s.activo ? "border-gray-200/80" : "border-gray-200 opacity-55"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-lumica-50 border border-lumica-100 shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={s.imagen_url || defaultImageForCategory(s.categoria)}
                          alt={s.nombre}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-sm text-ink leading-snug">{s.nombre}</p>
                          <span className="font-serif font-bold text-base text-lumica-600 shrink-0">
                            {formatCLP(s.precio)}
                          </span>
                        </div>
                        <p className="text-[11px] text-ink-subtle mt-1">
                          {s.duracion_min} min ·{" "}
                          <span className="font-semibold text-lumica-600">{s.categoria}</span>
                          {s.recomendado ? " · ★ Recomendado" : ""}
                        </p>
                        <p className="text-xs text-ink-muted mt-1.5 leading-relaxed line-clamp-2">
                          {truncateText(s.descripcionCompleta || s.descripcionCorta, 105)}
                        </p>
                        <p className="text-[10px] font-semibold mt-1 text-ink-subtle">
                          {s.mostrarIncluye !== false && s.incluye.length > 0
                            ? `✓ Qué incluye: ${s.incluye.length} ${s.incluye.length === 1 ? "punto" : "puntos"}`
                            : "· Sin bloque “¿Qué incluye?”"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => {
                          setStore(updateServicio(s.id, { activo: !s.activo }));
                          showToast(s.activo ? "Servicio ocultado." : "Servicio activado.");
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                          s.activo
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {s.activo ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        {s.activo ? "Visible" : "Oculto"}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditService(s)}
                          className="inline-flex items-center gap-1 rounded-lg bg-lumica-50 hover:bg-lumica-100 text-lumica-700 px-3 py-1.5 text-xs font-bold"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Editar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDialog({
                              title: "¿Eliminar servicio?",
                              message: `¿Estás seguro de que quieres eliminar el servicio "${s.nombre}"? Confirma, ¿sí o no?`,
                              variant: "danger",
                              confirmLabel: "Sí, eliminar",
                              onConfirm: () => {
                                setStore(deleteServicio(s.id));
                                showToast(`"${s.nombre}" eliminado.`);
                              },
                            })
                          }
                          className="rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 p-1.5"
                          aria-label="Eliminar servicio"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= 4. EQUIPO / AYUDANTES (EDITAR TARJETA INICIAL, TÍTULOS Y FOTOS) ================= */}
          {activeTab === "equipo" && store && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-bold text-ink">
                    Quién atiende / Equipo ({store.profesionales.length})
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Edita la tarjeta inicial de presentación, agrega títulos o certificaciones, cambia fotos y gestiona ayudantes.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!editingTeamHeading) {
                        setTeamEyebrowInput(store.siteContent.equipoEyebrow ?? "QUIÉN TE ATIENDE");
                        setTeamTitleInput(
                          store.siteContent.equipoTitulo ?? `El equipo de ${NEGOCIO_LUMICA.nombre}`
                        );
                      }
                      setEditingTeamHeading((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-lumica-200 bg-lumica-50 hover:bg-lumica-100 text-lumica-700 text-xs font-bold px-3.5 py-2.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {editingTeamHeading ? "Cerrar título" : "Editar título de sección"}
                  </button>
                  <button
                    type="button"
                    onClick={openCreateProf}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-4 py-2.5 shadow-pink"
                  >
                    <UserPlus className="w-4 h-4" /> Agregar ayudante
                  </button>
                </div>
              </div>

              {/* Editor rápido del título de la sección Equipo en portada */}
              {editingTeamHeading && (
                <form
                  onSubmit={handleSaveTeamHeading}
                  className="rounded-2xl bg-lumica-50/60 border border-lumica-200 p-4 sm:p-5 space-y-3 text-xs"
                >
                  <p className="font-bold text-ink text-sm">
                    Encabezado visible arriba de las tarjetas del equipo (Portada)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-ink mb-1">
                        Subtítulo pequeño superior (opcional)
                      </label>
                      <input
                        type="text"
                        value={teamEyebrowInput}
                        onChange={(e) => setTeamEyebrowInput(e.target.value)}
                        placeholder="Ej: QUIÉN TE ATIENDE"
                        className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-lumica-400"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">
                        Título principal de la sección
                      </label>
                      <input
                        type="text"
                        value={teamTitleInput}
                        onChange={(e) => setTeamTitleInput(e.target.value)}
                        placeholder="Ej: El equipo de Lumica Beauty"
                        className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-lumica-400"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingTeamHeading(false)}
                      className="rounded-xl border border-gray-200 bg-white px-4 py-2 font-semibold text-ink-muted"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold px-4 py-2 shadow-pink"
                    >
                      Guardar encabezado
                    </button>
                  </div>
                </form>
              )}

              {showAddProfForm && (
                <form
                  onSubmit={handleSaveProfesional}
                  className="rounded-2xl bg-white border-2 border-lumica-300 p-5 shadow-soft space-y-4 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg font-bold text-ink">
                      {editingProfId
                        ? "Editar tarjeta de presentación del equipo"
                        : "Nuevo ayudante o trabajador"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowAddProfForm(false)}
                      className="rounded-full p-1 hover:bg-gray-100 text-ink-muted"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block font-semibold text-ink mb-1">Nombre *</label>
                      <input
                        type="text"
                        required
                        value={profNombre}
                        onChange={(e) => setProfNombre(e.target.value)}
                        placeholder="Ej: Lucía Michea / Valentina Muñoz"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Cargo / Rol</label>
                      <input
                        type="text"
                        value={profRol}
                        onChange={(e) => setProfRol(e.target.value)}
                        placeholder="Ej: Fundadora & Especialista Principal"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">
                        Título o certificación profesional (opcional)
                      </label>
                      <input
                        type="text"
                        value={profTitulo}
                        onChange={(e) => setProfTitulo(e.target.value)}
                        placeholder="Ej: Esteticista Integral · Certificada en Lifting Coreano"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                      />
                      <p className="mt-1 text-[11px] text-ink-subtle">
                        Si sacas un título, diplomado o certificación, aparece destacado en tu tarjeta inicial.
                      </p>
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">
                        Experiencia (opcional)
                      </label>
                      <input
                        type="text"
                        value={profExperiencia}
                        onChange={(e) => setProfExperiencia(e.target.value)}
                        placeholder="Ej: 5 años de experiencia"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-ink mb-1">
                        Instagram o enlace de trabajos (opcional)
                      </label>
                      <input
                        type="url"
                        value={profInstagram}
                        onChange={(e) => setProfInstagram(e.target.value)}
                        placeholder="https://instagram.com/lumicabeauty.cl (déjalo vacío si no quieres mostrar el botón)"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                      />
                    </div>
                    {(!editingProfId || editingProfId !== NEGOCIO_LUMICA.especialista.id) && (
                      <>
                        <div>
                          <label className="block font-semibold text-ink mb-1">
                            Correo de acceso (para entrar a su horario) *
                          </label>
                          <input
                            type="email"
                            required
                            value={profCorreo}
                            onChange={(e) => setProfCorreo(e.target.value)}
                            placeholder="ayudante@lumicabeauty.cl"
                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-ink mb-1">
                            Contraseña de acceso del ayudante *
                          </label>
                          <input
                            type="password"
                            required
                            value={profPassword}
                            onChange={(e) => setProfPassword(e.target.value)}
                            placeholder="Mínimo 6 caracteres"
                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                          />
                        </div>
                      </>
                    )}
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-ink mb-1">Foto de perfil</label>
                      <label className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-lumica-400 bg-lumica-50/50 hover:bg-lumica-50 px-3 py-2.5 font-semibold text-lumica-700 cursor-pointer">
                        <Camera className="w-4 h-4" />
                        {profFoto ? "Foto cargada · Cambiar" : "Subir foto desde celular/PC"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleProfPhotoUpload(e.target.files?.[0])}
                        />
                      </label>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-ink mb-1">
                        Presentación / Biografía (visible en la tarjeta inicial)
                      </label>
                      <textarea
                        rows={3}
                        value={profBio}
                        onChange={(e) => setProfBio(e.target.value)}
                        placeholder="Cuenta tu experiencia, especialidad y qué hace único tu trabajo..."
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400 resize-y"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <label className="block font-semibold text-ink">
                      Especialidades / Etiquetas en la tarjeta
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        "Lifting de pestañas",
                        "Diseño de cejas",
                        "Laminado de cejas",
                        "Manicure",
                        "Esmaltado permanente",
                      ].map((spec) => {
                        const checked = profSpecs.includes(spec);
                        return (
                          <button
                            key={spec}
                            type="button"
                            onClick={() => toggleProfSpec(spec)}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold border ${
                              checked
                                ? "bg-lumica-500 border-lumica-500 text-white"
                                : "bg-white border-gray-200 text-ink-muted"
                            }`}
                          >
                            {spec}
                          </button>
                        );
                      })}
                      {/* Chips personalizados agregados por la admin */}
                      {profSpecs
                        .filter(
                          (sp) =>
                            ![
                              "Lifting de pestañas",
                              "Diseño de cejas",
                              "Laminado de cejas",
                              "Manicure",
                              "Esmaltado permanente",
                            ].includes(sp)
                        )
                        .map((custom) => (
                          <button
                            key={custom}
                            type="button"
                            onClick={() => toggleProfSpec(custom)}
                            className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold border bg-lumica-500 border-lumica-500 text-white"
                          >
                            {custom} <X className="w-3 h-3" />
                          </button>
                        ))}
                    </div>

                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={profCustomSpec}
                        onChange={(e) => setProfCustomSpec(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddCustomProfSpec();
                          }
                        }}
                        placeholder="Agregar otra especialidad o etiqueta (ej: Técnica Coreana)"
                        className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-xs outline-none focus:border-lumica-400"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomProfSpec}
                        className="rounded-xl border border-lumica-300 bg-lumica-50 hover:bg-lumica-100 text-lumica-700 font-bold px-3.5 py-2 text-xs shrink-0"
                      >
                        + Agregar
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 font-semibold text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={profActivo}
                        onChange={(e) => setProfActivo(e.target.checked)}
                      />
                      Disponible para reservar online
                    </label>
                    <button
                      type="submit"
                      className="rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold px-5 py-2.5 shadow-pink"
                    >
                      {editingProfId ? "Guardar cambios" : "Crear ayudante"}
                    </button>
                  </div>
                </form>
              )}

              {/* Tarjetas de cada profesional con botón rápido de Cambiar foto, Editar y Eliminar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {store.profesionales.map((p) => {
                  const isMain = p.id === NEGOCIO_LUMICA.especialista.id;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-2xl bg-white border p-4 space-y-3.5 ${
                        p.activo ? "border-lumica-200" : "border-gray-200 opacity-60"
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-giftcard-gradient text-white font-serif font-bold text-2xl flex items-center justify-center shrink-0 shadow-sm">
                          {p.fotoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.fotoUrl}
                              alt={p.nombre}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            p.nombre.slice(0, 1).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-base text-ink truncate">{p.nombre}</p>
                          <p className="text-xs text-lumica-600 font-semibold">
                            {[p.rol, p.experiencia].filter(Boolean).join(" · ")}
                          </p>
                          {p.titulo && (
                            <p className="mt-1 inline-flex items-center gap-1 rounded-lg bg-lumica-50 border border-lumica-200 px-2 py-0.5 text-[11px] font-bold text-lumica-700">
                              <Award className="w-3 h-3 text-lumica-500 shrink-0" />
                              <span className="truncate">{p.titulo}</span>
                            </p>
                          )}
                          {p.correoAcceso && (
                            <p className="text-[11px] font-mono text-ink-subtle truncate mt-0.5">
                              {p.correoAcceso}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {p.especialidades.map((sp) => (
                          <span
                            key={sp}
                            className="rounded-full bg-lumica-50 border border-lumica-200 text-lumica-600 text-[10px] font-semibold px-2.5 py-0.5"
                          >
                            {sp}
                          </span>
                        ))}
                      </div>

                      <div className="pt-2.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-1 rounded-lg bg-lumica-50 hover:bg-lumica-100 text-lumica-700 px-3 py-1.5 text-xs font-bold cursor-pointer">
                          <Camera className="w-3.5 h-3.5" /> Cambiar foto
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleProfPhotoUpload(e.target.files?.[0], p.id)}
                          />
                        </label>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditProf(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 hover:border-lumica-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-lumica-500" /> Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setStore(updateProfesional(p.id, { activo: !p.activo }));
                              showToast(
                                p.activo ? `${p.nombre} pausada.` : `${p.nombre} activada.`
                              );
                            }}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                              p.activo
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {p.activo ? "Activa" : "Pausa"}
                          </button>
                          {!isMain && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDialog({
                                  title: "¿Eliminar ayudante?",
                                  message: `¿Estás seguro de que quieres eliminar a "${p.nombre}" del equipo? Confirma, ¿sí o no?`,
                                  variant: "danger",
                                  confirmLabel: "Sí, eliminar",
                                  onConfirm: () => {
                                    setStore(deleteProfesional(p.id));
                                    showToast(`Ayudante "${p.nombre}" eliminada.`);
                                  },
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-1.5 text-xs font-bold"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Eliminar
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= 5. CUPONES ================= */}
          {activeTab === "cupones" && store && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-bold text-ink">
                    Cupones ({store.cuponesAdmin.length})
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Crea descuentos y asígnalos a todas las clientas o a una clienta específica.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => selectTab("clientas")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold px-3.5 py-2.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Cupón cumpleaños (
                    {store.birthdayConfig.diasAntes} días antes)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddCuponForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-4 py-2.5 shadow-pink"
                  >
                    <Plus className="w-4 h-4" /> Nuevo cupón
                  </button>
                </div>
              </div>

              {showAddCuponForm && (
                <form
                  onSubmit={handleCreateCupon}
                  className="rounded-2xl bg-white border-2 border-lumica-300 p-5 shadow-soft space-y-3.5 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-ink mb-1">Código *</label>
                      <input
                        type="text"
                        required
                        value={cupCodigo}
                        onChange={(e) => setCupCodigo(e.target.value.toUpperCase())}
                        placeholder="Ej: VERANO15"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-mono font-bold uppercase outline-none focus:border-lumica-400"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Título *</label>
                      <input
                        type="text"
                        required
                        value={cupTitulo}
                        onChange={(e) => setCupTitulo(e.target.value)}
                        placeholder="Ej: 15% OFF Mes de Verano"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Tipo</label>
                      <select
                        value={cupTipo}
                        onChange={(e) => setCupTipo(e.target.value as "porcentaje" | "monto_fijo")}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none"
                      >
                        <option value="porcentaje">Porcentaje (%)</option>
                        <option value="monto_fijo">Monto fijo ($ CLP)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Valor</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={cupValor}
                        onChange={(e) => setCupValor(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-bold text-lumica-600 outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-ink mb-1">Asignar a</label>
                      <select
                        value={cupAsignadoA}
                        onChange={(e) => setCupAsignadoA(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none"
                      >
                        <option value="todas">Todas las clientas (público)</option>
                        <option value="clienta@lumicabeauty.cl">
                          Camila Araya (Clienta Demo — clienta@lumicabeauty.cl)
                        </option>
                        <option value="otra">Otra clienta específica...</option>
                      </select>
                    </div>
                    {cupAsignadoA === "otra" && (
                      <div className="sm:col-span-2">
                        <input
                          type="text"
                          value={cupCustomClient}
                          onChange={(e) => setCupCustomClient(e.target.value)}
                          placeholder="Correo o nombre de la clienta"
                          className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block font-semibold text-ink mb-1">
                        Vigencia límite (días)
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={365}
                        value={cupDiasVigencia}
                        onChange={(e) => setCupDiasVigencia(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-bold text-ink outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">
                        Cupos máximos (límite de usos)
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={500}
                        value={cupMaxUsos}
                        onChange={(e) => setCupMaxUsos(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-bold text-ink outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        value={cupDesc}
                        onChange={(e) => setCupDesc(e.target.value)}
                        placeholder="Descripción o condiciones (opcional)"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold px-6 py-2.5 shadow-pink"
                  >
                    Crear cupón limitado
                  </button>
                </form>
              )}

              <div className="space-y-3">
                {store.cuponesAdmin.map((cup) => {
                  const expired = isCouponExpired(cup);
                  const exhausted = isCouponExhausted(cup);
                  const daysLeft = getCouponDaysLeft(cup);
                  return (
                  <div
                    key={cup.id}
                    className={`rounded-2xl bg-white border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      cup.activo && !expired && !exhausted
                        ? "border-lumica-200"
                        : "border-gray-200 opacity-65"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="font-mono font-bold text-sm bg-lumica-50 border border-lumica-200 text-lumica-700 px-2.5 py-0.5 rounded-lg">
                          {cup.codigo}
                        </code>
                        <span className="rounded-full bg-lumica-500 text-white text-[11px] font-bold px-2.5 py-0.5">
                          {cup.tipo === "porcentaje" ? `-${cup.valor}%` : `-${formatCLP(cup.valor)}`}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold px-2.5 py-0.5">
                          <UserCheck className="w-3 h-3" />
                          {cup.asignadoA === "todas" ? "Todas" : cup.asignadoA}
                        </span>
                        {cup.maxUsos && (
                          <span
                            className={`rounded-full text-[11px] font-bold px-2.5 py-0.5 ${
                              exhausted
                                ? "bg-rose-100 text-rose-700"
                                : "bg-gray-100 text-ink-muted"
                            }`}
                          >
                            Usos: {cup.usos}/{cup.maxUsos}
                          </span>
                        )}
                        {cup.validoHasta && (
                          <span
                            className={`rounded-full text-[11px] font-bold px-2.5 py-0.5 ${
                              expired
                                ? "bg-rose-100 text-rose-700"
                                : "bg-amber-50 text-amber-800 border border-amber-200"
                            }`}
                          >
                            {expired
                              ? `Vencido (${formatChileanDate(cup.validoHasta)})`
                              : daysLeft !== null
                              ? `Vence en ${daysLeft}d (${formatChileanDate(cup.validoHasta)})`
                              : `Hasta ${formatChileanDate(cup.validoHasta)}`}
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-sm text-ink mt-1.5">{cup.titulo}</p>
                      <p className="text-xs text-ink-muted">{cup.descripcion}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const nextTarget =
                            cup.asignadoA === "todas" ? "clienta@lumicabeauty.cl" : "todas";
                          setStore(updateCuponAdmin(cup.id, { asignadoA: nextTarget }));
                          showToast(
                            nextTarget === "todas"
                              ? `${cup.codigo} ahora es público.`
                              : `${cup.codigo} asignado a Camila.`
                          );
                        }}
                        className="rounded-lg border border-indigo-200 bg-white text-indigo-700 text-xs font-semibold px-3 py-1.5"
                      >
                        {cup.asignadoA === "todas" ? "Asignar a Camila" : "Hacer público"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setStore(updateCuponAdmin(cup.id, { activo: !cup.activo }))
                        }
                        className={`rounded-lg border text-xs font-bold px-3 py-1.5 ${
                          cup.activo
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-gray-200 bg-gray-100 text-gray-600"
                        }`}
                      >
                        {cup.activo ? "Disponible" : "Oculto"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDialog({
                            title: "¿Eliminar cupón?",
                            message: `¿Estás seguro de que quieres eliminar el cupón "${cup.codigo}"? Confirma, ¿sí o no?`,
                            variant: "danger",
                            confirmLabel: "Sí, eliminar",
                            onConfirm: () => {
                              setStore(deleteCuponAdmin(cup.id));
                              showToast(`Cupón ${cup.codigo} eliminado.`);
                            },
                          })
                        }
                        className="rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 p-1.5"
                        aria-label="Eliminar cupón"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= 5.2 PUNTOS & PREMIOS (SOLO ADMIN) ================= */}
          {activeTab === "puntos" && store && (
            <AdminPointsManager
              store={store}
              onUpdate={setStore}
              onToast={showToast}
              onRequestConfirm={setConfirmDialog}
            />
          )}

          {/* ================= 5.5 GIFTCARDS & ENVÍO DE CORREO + DATOS BANCARIOS ================= */}
          {activeTab === "giftcards" && store && (
            <div className="space-y-5">
              {/* Tarjeta editable de datos bancarios para transferencias (solo Admin principal) */}
              <section className="rounded-2xl bg-white border border-lumica-200/80 p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                      CUENTA PARA TRANSFERENCIAS
                    </p>
                    <h2 className="mt-1 font-sans text-lg font-bold text-ink">
                      Datos bancarios visibles al pagar Giftcard
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!editingBank) {
                        setBankBanco(store.bancoTransferencia.banco);
                        setBankTipo(store.bancoTransferencia.tipoCuenta);
                        setBankNumero(store.bancoTransferencia.numeroCuenta);
                        setBankTitular(store.bancoTransferencia.titular);
                        setBankRut(store.bancoTransferencia.rut);
                        setBankCorreo(store.bancoTransferencia.correo);
                      }
                      setEditingBank((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-4 py-2 shadow-pink"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {editingBank ? "Cancelar" : "Editar datos bancarios"}
                  </button>
                </div>

                {editingBank ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setConfirmDialog({
                        title: "¿Guardar datos de transferencia?",
                        message:
                          "Se actualizarán los datos bancarios visibles para las clientas al transferir. ¿Confirmas?",
                        variant: "edit",
                        confirmLabel: "Sí, guardar datos",
                        onConfirm: () => {
                          setStore(
                            updateBancoTransferencia({
                              banco: bankBanco.trim(),
                              tipoCuenta: bankTipo.trim(),
                              numeroCuenta: bankNumero.trim(),
                              titular: bankTitular.trim(),
                              rut: bankRut.trim(),
                              correo: bankCorreo.trim(),
                            })
                          );
                          setEditingBank(false);
                          showToast("Datos bancarios actualizados al instante.");
                        },
                      });
                    }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1"
                  >
                    <div>
                      <label className="block font-semibold text-ink mb-1">Titular *</label>
                      <input
                        type="text"
                        required
                        value={bankTitular}
                        onChange={(e) => setBankTitular(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">RUT *</label>
                      <input
                        type="text"
                        required
                        value={bankRut}
                        onChange={(e) => setBankRut(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Banco *</label>
                      <input
                        type="text"
                        required
                        value={bankBanco}
                        onChange={(e) => setBankBanco(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Tipo de cuenta *</label>
                      <input
                        type="text"
                        required
                        value={bankTipo}
                        onChange={(e) => setBankTipo(e.target.value)}
                        placeholder="Cuenta Corriente / Cuenta Vista / CuentaRUT"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">N° de cuenta *</label>
                      <input
                        type="text"
                        required
                        value={bankNumero}
                        onChange={(e) => setBankNumero(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Correo de aviso *</label>
                      <input
                        type="email"
                        required
                        value={bankCorreo}
                        onChange={(e) => setBankCorreo(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2 pt-1">
                      <button
                        type="submit"
                        className="rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold px-5 py-2.5 text-xs shadow-pink"
                      >
                        Guardar datos de transferencia
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {[
                      { label: "Titular", value: store.bancoTransferencia.titular },
                      { label: "RUT", value: store.bancoTransferencia.rut },
                      { label: "Banco", value: store.bancoTransferencia.banco },
                      { label: "Tipo", value: store.bancoTransferencia.tipoCuenta },
                      { label: "N° Cuenta", value: store.bancoTransferencia.numeroCuenta },
                      { label: "Correo", value: store.bancoTransferencia.correo },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="rounded-xl bg-[#FAFAFC] border border-gray-200/80 px-3 py-2"
                      >
                        <p className="text-[10px] font-semibold uppercase text-ink-subtle">
                          {row.label}
                        </p>
                        <p className="font-bold text-ink truncate mt-0.5">{row.value}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                    VENTAS DE GIFTCARDS · CORREO + PDF AUTOMÁTICO
                  </p>
                  <h2 className="mt-1 font-serif text-xl font-bold text-ink">
                    Solicitudes de Giftcards ({store.giftcards.length})
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Aprueba pagos por transferencia o revisa pagos online, envía el correo con el
                    código y descarga el PDF listo para regalar.
                  </p>
                </div>
                <Link
                  href="/giftcards"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-50 border border-lumica-200 text-lumica-700 text-xs font-bold px-3.5 py-2 self-start sm:self-auto"
                >
                  <Gift className="w-4 h-4" /> Ir a /giftcards
                </Link>
              </div>

              <div className="space-y-3">
                {store.giftcards.map((gc) => (
                  <div
                    key={gc.id}
                    className="rounded-2xl border border-gray-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="font-mono font-bold text-sm bg-lumica-50 border border-lumica-200 text-lumica-700 px-2.5 py-0.5 rounded-lg">
                          {gc.codigo}
                        </code>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            gc.estado === "aprobada"
                              ? "bg-emerald-50 text-emerald-700"
                              : gc.estado === "canjeada"
                              ? "bg-gray-100 text-gray-600"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {gc.estado === "aprobada"
                            ? "Aprobada · Correo enviado"
                            : gc.estado === "canjeada"
                            ? "Canjeada"
                            : "Pendiente validación"}
                        </span>
                      </div>
                      <p className="font-bold text-sm text-ink">
                        {gc.servicio_nombre} ·{" "}
                        <span className="text-lumica-600">{formatCLP(gc.monto)}</span>
                      </p>
                      <p className="text-ink-muted">
                        Para: <strong>{gc.para_nombre}</strong> · De: <strong>{gc.de_nombre}</strong>{" "}
                        · Comprador: {gc.comprador_correo}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {gc.estado === "pendiente_validacion" && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDialog({
                              title: "¿Aprobar pago y enviar Giftcard por correo?",
                              message: `¿Estás seguro de que quieres aprobar la Giftcard ${gc.codigo} y enviar el correo con PDF a ${gc.comprador_correo}? Confirma, ¿sí o no?`,
                              variant: "edit",
                              confirmLabel: "Sí, aprobar y enviar correo",
                              onConfirm: () => {
                                setStore(updateGiftcardEstado(gc.id, "aprobada"));
                                showToast(
                                  `Giftcard ${gc.codigo} aprobada y correo con PDF enviado a ${gc.comprador_correo} (Demo).`
                                );
                              },
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2"
                        >
                          <Mail className="w-3.5 h-3.5" /> Aprobar & Enviar Correo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openPrintableGiftcardPdf(gc)}
                        className="inline-flex items-center gap-1 rounded-xl bg-lumica-50 hover:bg-lumica-100 text-lumica-700 border border-lumica-200 text-xs font-bold px-3 py-2"
                      >
                        <FileDown className="w-3.5 h-3.5" /> Ver PDF
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDialog({
                            title: "¿Eliminar solicitud de Giftcard?",
                            message: `¿Estás seguro de que quieres eliminar la Giftcard "${gc.codigo}"? Confirma, ¿sí o no?`,
                            variant: "danger",
                            confirmLabel: "Sí, eliminar",
                            onConfirm: () => {
                              setStore(deleteGiftcardSolicitud(gc.id));
                              showToast(`Giftcard ${gc.codigo} eliminada.`);
                            },
                          })
                        }
                        className="rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 p-2"
                        aria-label="Eliminar giftcard"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              </section>
            </div>
          )}

          {/* ================= 6. BOT WHATSAPP ================= */}
          {activeTab === "manana" && store && (
            <div className="space-y-5">
              <section className="rounded-2xl bg-white border border-lumica-200/90 p-5 shadow-xs space-y-4">
                <h2 className="font-serif text-xl font-bold text-ink">
                  Bot WhatsApp independiente
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-ink mb-1">Número del Bot</label>
                    <input
                      type="text"
                      value={store.botConfig.numeroBotIndependiente}
                      onChange={(e) =>
                        setStore(updateBotConfig({ numeroBotIndependiente: e.target.value }))
                      }
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">WhatsApp Admin</label>
                    <input
                      type="text"
                      value={store.botConfig.numeroAdminDestino}
                      onChange={(e) =>
                        setStore(updateBotConfig({ numeroAdminDestino: e.target.value }))
                      }
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Hora recordatorio hoy</label>
                    <input
                      type="time"
                      value={store.botConfig.horaRecordatorioMismoDia}
                      onChange={(e) =>
                        setStore(updateBotConfig({ horaRecordatorioMismoDia: e.target.value }))
                      }
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs space-y-3">
                <h3 className="font-serif text-lg font-bold text-ink">
                  Recordatorios de hoy ({citasHoyActivas.length}) y mañana ({citasManana.length})
                </h3>
                {[...citasHoyActivas, ...citasManana].map((c) => {
                  const srv = allServicios.find((s) => s.id === c.servicio_id);
                  const link = buildWhatsAppReminderLink(c, srv?.nombre ?? "Servicio");
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl border border-gray-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-ink">
                          {c.fecha_local === todayISO ? "HOY" : "MAÑANA"} {c.hora_inicio_local} ·{" "}
                          {c.cliente_nombre}
                        </p>
                        <p className="text-ink-muted">
                          {srv?.nombre} · {c.cliente_telefono}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 text-white font-semibold px-3 py-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Recordar $0
                        </a>
                        <button
                          type="button"
                          onClick={() => handleSimulateMetaSend(c.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-lumica-50 text-lumica-700 border border-lumica-200 font-semibold px-3 py-1.5"
                        >
                          <Send className="w-3.5 h-3.5" /> Simular Bot
                        </button>
                      </div>
                    </div>
                  );
                })}
              </section>

              {(() => {
                const sample = citasHoyActivas[0] ?? citasManana[0] ?? store.citas[0];
                const srvName =
                  allServicios.find((s) => s.id === sample?.servicio_id)?.nombre ?? "Servicio";
                if (!sample) return null;
                return (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-2xl bg-[#E7F8EE] border border-emerald-200 p-4">
                      <p className="font-bold text-emerald-900 mb-1">1. Confirmación clienta</p>
                      <p className="whitespace-pre-line text-ink">
                        {buildClientConfirmationText(sample, srvName)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-lumica-50 border border-lumica-200 p-4">
                      <p className="font-bold text-lumica-800 mb-1">2. Recordatorio mismo día</p>
                      <p className="whitespace-pre-line text-ink">
                        {buildSameDayReminderText(sample, srvName)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200 p-4">
                      <p className="font-bold text-indigo-900 mb-1">3. Aviso al Admin</p>
                      <p className="whitespace-pre-line text-ink">
                        {buildAdminAlertText(sample, srvName)}
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ================= 7. ESTADÍSTICAS & EXCEL ================= */}
          {activeTab === "estadisticas" && (
            <AdminStatsPanel citas={store?.citas ?? []} servicios={allServicios} />
          )}

          {/* ================= 8. HORARIOS & BLOQUEOS (DÍA COMPLETO / RANGO — FORMATO CHILE) ================= */}
          {activeTab === "horarios" && store && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              <section className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                  HORA CHILE (AMERICA/SANTIAGO)
                </p>
                <h2 className="mt-1 font-serif text-lg font-bold text-ink">
                  Horarios de atención semanal
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Activa o cierra días habituales de atención.
                </p>
                <div className="mt-4 divide-y divide-gray-100">
                  {store.horarios.map((h) => (
                    <div key={h.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm text-ink">{h.nombreDia}</p>
                        <p className="text-xs text-ink-muted">
                          {h.activo ? `${h.hora_inicio} - ${h.hora_fin} hrs` : "Cerrado"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleHorario(h.dia_semana)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                          h.activo ? "bg-lumica-500 text-white" : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {h.activo ? "Abierto" : "Cerrado"}
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl bg-white border border-lumica-200/90 p-5 shadow-xs space-y-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
                    BLOQUEOS · DD/MM/AAAA
                  </p>
                  <h2 className="mt-1 font-serif text-lg font-bold text-ink">
                    Bloquear días o rangos horarios
                  </h2>
                </div>

                {/* Solo 2 pestañas limpias: Bloquear día completo vs Rango de horario */}
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-lumica-50 border border-lumica-100">
                  <button
                    type="button"
                    onClick={() => setBlockMode("dia_completo")}
                    className={`rounded-lg py-2 px-2 text-xs font-bold transition-all ${
                      blockMode === "dia_completo"
                        ? "bg-lumica-500 text-white shadow-sm"
                        : "text-lumica-700 hover:bg-white/70"
                    }`}
                  >
                    Bloquear día completo
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlockMode("rango")}
                    className={`rounded-lg py-2 px-2 text-xs font-bold transition-all ${
                      blockMode === "rango"
                        ? "bg-lumica-500 text-white shadow-sm"
                        : "text-lumica-700 hover:bg-white/70"
                    }`}
                  >
                    Rango de horario
                  </button>
                </div>

                <form onSubmit={handleAddBloqueo} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-ink mb-1">
                      Fecha (Día / Mes / Año — Chile)
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <span className="block text-[10px] text-ink-subtle mb-0.5">Día</span>
                        <input
                          type="number"
                          min={1}
                          max={31}
                          required
                          value={blockDia}
                          onChange={(e) => setBlockDia(e.target.value)}
                          placeholder="25"
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-bold text-center outline-none focus:border-lumica-400"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-ink-subtle mb-0.5">Mes</span>
                        <select
                          value={blockMes}
                          onChange={(e) => setBlockMes(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-2 py-2 text-sm font-semibold outline-none focus:border-lumica-400"
                        >
                          {[
                            ["01", "01 - Ene"],
                            ["02", "02 - Feb"],
                            ["03", "03 - Mar"],
                            ["04", "04 - Abr"],
                            ["05", "05 - May"],
                            ["06", "06 - Jun"],
                            ["07", "07 - Jul"],
                            ["08", "08 - Ago"],
                            ["09", "09 - Sep"],
                            ["10", "10 - Oct"],
                            ["11", "11 - Nov"],
                            ["12", "12 - Dic"],
                          ].map(([val, lbl]) => (
                            <option key={val} value={val}>
                              {lbl}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <span className="block text-[10px] text-ink-subtle mb-0.5">Año</span>
                        <input
                          type="number"
                          min={2026}
                          max={2030}
                          required
                          value={blockAnio}
                          onChange={(e) => setBlockAnio(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-bold text-center outline-none focus:border-lumica-400"
                        />
                      </div>
                    </div>
                  </div>

                  {blockMode === "rango" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-ink mb-1">Desde (Chile)</label>
                        <input
                          type="time"
                          value={blockStart}
                          onChange={(e) => setBlockStart(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-ink mb-1">Hasta (Chile)</label>
                        <input
                          type="time"
                          value={blockEnd}
                          onChange={(e) => setBlockEnd(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-ink mb-1">Motivo (opcional)</label>
                    <input
                      type="text"
                      value={blockMotivo}
                      onChange={(e) => setBlockMotivo(e.target.value)}
                      placeholder="Opcional (ej: Feriado, pausa, trámite...)"
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-lumica-400"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold py-3 shadow-pink"
                  >
                    {blockMode === "dia_completo"
                      ? `Bloquear día completo (${blockDia.padStart(2, "0")}/${blockMes}/${blockAnio})`
                      : `Bloquear rango (${blockStart} - ${blockEnd} hrs)`}
                  </button>
                </form>

                {store.bloqueos.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-gray-100 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
                      Bloqueos activos ({store.bloqueos.length})
                    </p>
                    {store.bloqueos.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl bg-lumica-50 border border-lumica-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-ink">
                              {formatChileanDate(b.fecha_local)}
                            </span>
                            {b.diaCompleto ? (
                              <span className="rounded-full bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5">
                                DÍA COMPLETO
                              </span>
                            ) : (
                              <span className="font-semibold text-lumica-700">
                                {b.hora_inicio} - {b.hora_fin} hrs
                              </span>
                            )}
                          </div>
                          {b.motivo && <p className="text-ink-muted mt-0.5">{b.motivo}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveBloqueo(b.id)}
                          className="text-rose-500 hover:text-rose-700 p-1.5"
                          aria-label="Eliminar bloqueo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ================= 9. SUPABASE & SEO ================= */}
          {activeTab === "arquitectura" && (
            <section className="rounded-2xl bg-white border border-gray-200/80 p-6 shadow-xs space-y-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-6 h-6 text-lumica-500 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-serif text-xl font-bold text-ink">
                    Arquitectura Híbrida + SQL Supabase listo
                  </h2>
                  <p className="text-xs sm:text-sm text-ink-muted mt-1">
                    Incluye <code>supabase/schema.sql</code> con 5 tablas multi-salón, RLS y
                    función atómica anti doble-reserva.
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  En modo demo los cambios (portada, fotos, servicios, ayudantes, cupones y citas)
                  se guardan en el navegador. Al conectar Supabase, pasarán a tu base PostgreSQL +
                  Storage.
                </span>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* ================= MODAL CONFLICTO AL BLOQUEAR DÍA CON RESERVAS EXISTENTES ================= */}
      {pendingBlockConflict && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/50 backdrop-blur-xs p-4"
          onClick={() => setPendingBlockConflict(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white border-2 border-amber-300 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold px-3 py-0.5">
                  ⚠️ Reservas encontradas el {formatChileanDate(pendingBlockConflict.isoDate)}
                </span>
                <h3 className="mt-2 font-serif text-xl font-bold text-ink">
                  Hay {pendingBlockConflict.affectedCitas.length}{" "}
                  {pendingBlockConflict.affectedCitas.length === 1
                    ? "clienta con hora reservada"
                    : "clientas con hora reservada"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingBlockConflict(null)}
                className="rounded-full p-1 hover:bg-gray-100 text-ink-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              Si bloqueas{" "}
              <strong>
                {pendingBlockConflict.diaCompleto
                  ? `el día completo (${formatChileanDate(pendingBlockConflict.isoDate)})`
                  : `${formatChileanDate(pendingBlockConflict.isoDate)} de ${
                      pendingBlockConflict.horaInicio
                    } a ${pendingBlockConflict.horaFin} hrs`}
              </strong>
              , estas clientas ya tenían cita agendada:
            </p>

            <div className="space-y-2 max-h-44 overflow-y-auto">
              {pendingBlockConflict.affectedCitas.map((c) => {
                const srv = allServicios.find((s) => s.id === c.servicio_id);
                return (
                  <div
                    key={c.id}
                    className="rounded-xl bg-amber-50/70 border border-amber-200 px-3.5 py-2.5 text-xs flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-ink">
                        {c.hora_inicio_local} hrs · {c.cliente_nombre}
                      </p>
                      <p className="text-ink-muted">
                        {srv?.nombre ?? "Servicio"} · {c.cliente_telefono}
                      </p>
                    </div>
                    <span className="rounded-full bg-white border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800 uppercase">
                      {c.estado}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() =>
                  commitBlock({
                    ...pendingBlockConflict,
                    cancelAffectedCitas: pendingBlockConflict.affectedCitas,
                  })
                }
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm py-3 px-4 shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                Bloquear, cancelar citas y avisar por WhatsApp (Recomendado)
              </button>

              <button
                type="button"
                onClick={() =>
                  commitBlock({
                    ...pendingBlockConflict,
                    cancelAffectedCitas: [],
                  })
                }
                className="w-full rounded-xl bg-lumica-50 hover:bg-lumica-100 border border-lumica-200 text-lumica-700 font-bold text-xs sm:text-sm py-2.5 px-4"
              >
                Solo bloquear nuevas citas (mantener estas reservas)
              </button>

              <button
                type="button"
                onClick={() => setPendingBlockConflict(null)}
                className="w-full rounded-xl border border-gray-200 hover:bg-gray-50 text-ink-muted font-semibold text-xs py-2.5"
              >
                Cancelar y volver
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL CONFIRMACIÓN SÍ / NO ================= */}
      <ConfirmActionModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />

      {/* ================= MODAL CANCELAR CITA + WHATSAPP ================= */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-xs p-4"
          onClick={() => setCancelTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-rose-200 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                  Cancelar reserva y notificar
                </p>
                <h3 className="mt-1 font-serif text-xl font-bold text-ink">
                  ¿Cancelar la cita de {cancelTarget.cliente_nombre}?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-full p-1 hover:bg-gray-100 text-ink-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-ink-muted">
              Se cancelará para ti y para la clienta, liberando la hora del{" "}
              {cancelTarget.fecha_local} a las {cancelTarget.hora_inicio_local} hrs.
            </p>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Motivo (opcional)
              </label>
              <textarea
                rows={2}
                value={cancelMotivo}
                onChange={(e) => setCancelMotivo(e.target.value)}
                className="w-full rounded-xl border border-gray-200 focus:border-rose-400 outline-none px-3 py-2 text-xs sm:text-sm resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-ink-muted"
              >
                Volver
              </button>
              <button
                type="button"
                onClick={confirmCancelWithWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 text-xs font-bold"
              >
                <XCircle className="w-4 h-4" /> Confirmar cancelación
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
