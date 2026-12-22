"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  MessageCircle,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  BloqueoManual,
  Cita,
  EstadoCita,
  HorarioAtencion,
  Servicio,
  formatCLP,
} from "@/lib/data";
import {
  buildWhatsAppReminderLink,
  formatChileanDate,
  formatFriendlyDate,
  formatLocalDateISO,
  parseLocalDate,
} from "@/lib/booking-engine";

interface AdminAgendaViewProps {
  citas: Cita[];
  servicios: Servicio[];
  horarios: HorarioAtencion[];
  bloqueos: BloqueoManual[];
  todayISO: string;
  readOnly?: boolean;
  onStatusChange: (citaId: string, estado: EstadoCita) => void;
  onCancelClick: (cita: Cita) => void;
  onCompleteAllToday: () => void;
  onArchiveCompleted: () => void;
  onPurgeCanceladas: () => void;
  onPurgeNoShow: () => void;
  onCleanSingleCita: (cita: Cita) => void;
}

type AgendaMode = "proximas" | "hoy" | "calendario" | "todas";
type UpcomingSubFilter = "ambas" | "confirmada" | "pendiente";

const STATUS_BADGE: Record<EstadoCita, string> = {
  pendiente: "bg-amber-50 text-amber-700 border-amber-200",
  confirmada: "bg-lumica-50 text-lumica-700 border-lumica-200",
  completada: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelada: "bg-gray-100 text-gray-600 border-gray-200",
  no_show: "bg-rose-50 text-rose-700 border-rose-200",
};

const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

function capitalizeFirst(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function AdminAgendaView({
  citas,
  servicios,
  horarios,
  bloqueos,
  todayISO,
  readOnly = false,
  onStatusChange,
  onCancelClick,
  onCompleteAllToday,
  onArchiveCompleted,
  onPurgeCanceladas,
  onPurgeNoShow,
  onCleanSingleCita,
}: AdminAgendaViewProps) {
  const [mode, setMode] = useState<AgendaMode>("proximas");
  const [upcomingFilter, setUpcomingFilter] = useState<UpcomingSubFilter>("ambas");
  const [allStatusFilter, setAllStatusFilter] = useState<"todas" | EstadoCita>("todas");
  const [showArchived, setShowArchived] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(12);

  // Calendario mensual
  const todayDate = useMemo(() => parseLocalDate(todayISO), [todayISO]);
  const [calYear, setCalYear] = useState(todayDate.getFullYear());
  const [calMonth, setCalMonth] = useState(todayDate.getMonth());
  const [selectedCalDate, setSelectedCalDate] = useState<string>(todayISO);

  // 1. Próximas (SOLO pendientes y confirmadas, de hoy en adelante, ordenadas de la más cercana a la más lejana)
  const upcomingCitas = useMemo(() => {
    return citas
      .filter((c) => {
        if (c.fecha_local < todayISO) return false;
        if (c.estado !== "pendiente" && c.estado !== "confirmada") return false;
        if (upcomingFilter !== "ambas" && c.estado !== upcomingFilter) return false;
        return true;
      })
      .sort((a, b) =>
        `${a.fecha_local} ${a.hora_inicio_local}`.localeCompare(
          `${b.fecha_local} ${b.hora_inicio_local}`
        )
      );
  }, [citas, todayISO, upcomingFilter]);

  const upcomingByDay = useMemo(() => {
    const map = new Map<string, Cita[]>();
    for (const c of upcomingCitas) {
      const list = map.get(c.fecha_local) ?? [];
      list.push(c);
      map.set(c.fecha_local, list);
    }
    return Array.from(map.entries()).map(([fecha, list]) => ({
      fecha,
      citas: list
        .slice()
        .sort((a, b) => a.hora_inicio_local.localeCompare(b.hora_inicio_local)),
    }));
  }, [upcomingCitas]);

  // 2. Citas de Hoy
  const todayCitas = useMemo(() => {
    return citas
      .filter((c) => c.fecha_local === todayISO)
      .sort((a, b) => a.hora_inicio_local.localeCompare(b.hora_inicio_local));
  }, [citas, todayISO]);

  const todayPendingCount = useMemo(
    () => todayCitas.filter((c) => c.estado === "pendiente" || c.estado === "confirmada").length,
    [todayCitas]
  );

  // Contadores para botones de limpieza en "Todas"
  const cleanupCounts = useMemo(() => {
    const completadasVisibles = citas.filter(
      (c) => c.estado === "completada" && !c.archivada_agenda
    ).length;
    const archivadas = citas.filter((c) => c.archivada_agenda).length;
    const canceladas = citas.filter((c) => c.estado === "cancelada").length;
    const noShow = citas.filter((c) => c.estado === "no_show").length;
    return { completadasVisibles, archivadas, canceladas, noShow };
  }, [citas]);

  // 3. Todas las citas (oculta archivadas por defecto para no llenar la vista a largo plazo)
  const allFilteredCitas = useMemo(() => {
    return citas
      .filter((c) => {
        if (!showArchived && c.archivada_agenda) return false;
        if (allStatusFilter !== "todas" && c.estado !== allStatusFilter) return false;
        return true;
      })
      .sort((a, b) =>
        `${b.fecha_local} ${b.hora_inicio_local}`.localeCompare(
          `${a.fecha_local} ${a.hora_inicio_local}`
        )
      );
  }, [citas, allStatusFilter, showArchived]);

  // 4. Datos del Calendario Mensual
  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(calYear, calMonth, 1);
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

    const cells: Array<{
      iso: string | null;
      dayNum?: number;
      activeCount?: number;
      completedCount?: number;
      isBlockedFull?: boolean;
    }> = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = formatLocalDateISO(new Date(calYear, calMonth, d));
      const dayCitas = citas.filter((c) => c.fecha_local === iso && c.estado !== "cancelada");
      const activeCount = dayCitas.filter(
        (c) => c.estado === "pendiente" || c.estado === "confirmada"
      ).length;
      const completedCount = dayCitas.filter((c) => c.estado === "completada").length;
      const isBlockedFull = bloqueos.some((b) => b.fecha_local === iso && b.diaCompleto);
      cells.push({ iso, dayNum: d, activeCount, completedCount, isBlockedFull });
    }
    return cells;
  }, [calYear, calMonth, citas, bloqueos]);

  const selectedDayInfo = useMemo(() => {
    const dayCitas = citas
      .filter((c) => c.fecha_local === selectedCalDate)
      .sort((a, b) => a.hora_inicio_local.localeCompare(b.hora_inicio_local));
    const nonCanceled = dayCitas.filter((c) => c.estado !== "cancelada");
    const dayOfWeek = parseLocalDate(selectedCalDate).getDay();
    const horario = horarios.find((h) => h.dia_semana === dayOfWeek);
    const dayBlocks = bloqueos.filter((b) => b.fecha_local === selectedCalDate);
    const isFullBlocked = dayBlocks.some((b) => b.diaCompleto);

    const primeraCita = nonCanceled[0]?.hora_inicio_local ?? null;
    const ultimaCitaFin = nonCanceled.reduce(
      (max, cur) => (cur.hora_fin_local > max ? cur.hora_fin_local : max),
      nonCanceled[0]?.hora_fin_local ?? ""
    );

    return {
      dayCitas,
      nonCanceledCount: nonCanceled.length,
      horario,
      dayBlocks,
      isFullBlocked,
      primeraCita,
      ultimaCitaFin: nonCanceled.length > 0 ? ultimaCitaFin : null,
    };
  }, [selectedCalDate, citas, horarios, bloqueos]);

  function prevMonth() {
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  }

  function renderCitaCard(
    cita: Cita,
    options: { showDayHeader?: boolean; showCleanAction?: boolean } = {}
  ) {
    const { showDayHeader = true, showCleanAction = false } = options;
    const srv = servicios.find((s) => s.id === cita.servicio_id);
    const waLink = buildWhatsAppReminderLink(cita, srv?.nombre ?? "Servicio");
    const isActive = cita.estado === "pendiente" || cita.estado === "confirmada";
    const friendly = capitalizeFirst(formatFriendlyDate(cita.fecha_local));

    return (
      <div
        key={cita.id}
        className={`rounded-2xl border bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
          cita.archivada_agenda
            ? "border-gray-200 opacity-65"
            : "border-gray-200/80 hover:border-lumica-200"
        }`}
      >
        <div className="space-y-1 min-w-0">
          {showDayHeader && (
            <p className="text-[11px] font-bold text-lumica-600 flex items-center gap-1.5 flex-wrap">
              <span>{friendly}</span>
              <span className="text-ink-subtle font-normal">
                ({formatChileanDate(cita.fecha_local)})
              </span>
              {cita.archivada_agenda && (
                <span className="rounded-full bg-gray-100 text-gray-600 px-2 py-0.5 text-[10px]">
                  Archivada
                </span>
              )}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-lumica-50 border border-lumica-100 text-lumica-700 font-bold text-xs px-2 py-0.5">
              {cita.hora_inicio_local} - {cita.hora_fin_local} hrs
            </span>
            <span className="font-bold text-sm text-ink">{cita.cliente_nombre}</span>
            <span className="text-xs font-bold text-lumica-600">
              {formatCLP(cita.precio_cobrado)}
            </span>
          </div>
          <p className="text-xs font-medium text-ink-muted">
            {srv?.nombre ?? cita.servicio_id} ·{" "}
            <strong className="text-ink">{cita.profesional_nombre}</strong> ·{" "}
            <span className="text-ink-subtle">{cita.cliente_telefono}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {readOnly ? (
            <span
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold capitalize ${
                STATUS_BADGE[cita.estado]
              }`}
            >
              {cita.estado === "no_show" ? "No asistió" : cita.estado}
            </span>
          ) : (
            <>
              <select
                value={cita.estado}
                onChange={(e) => onStatusChange(cita.id, e.target.value as EstadoCita)}
                className={`rounded-xl border px-2.5 py-2 text-xs font-semibold outline-none cursor-pointer ${
                  STATUS_BADGE[cita.estado]
                }`}
              >
                <option value="pendiente">Pendiente</option>
                <option value="confirmada">Confirmada</option>
                <option value="completada">Completada</option>
                <option value="no_show">No asistió</option>
                <option value="cancelada">Cancelada</option>
              </select>

              {/* Pendientes y Confirmadas NUNCA se eliminan: solo se pueden Cancelar */}
              {isActive && (
                <button
                  type="button"
                  onClick={() => onCancelClick(cita)}
                  className="inline-flex items-center gap-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-2 text-xs font-semibold"
                >
                  <XCircle className="w-3.5 h-3.5" /> Cancelar
                </button>
              )}

              {/* Completadas (archivar sin dañar estadísticas) / Canceladas y No-show (eliminar) */}
              {showCleanAction && !isActive && (
                <button
                  type="button"
                  onClick={() => onCleanSingleCita(cita)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    cita.estado === "completada"
                      ? "bg-gray-50 hover:bg-gray-100 text-ink-muted border-gray-200"
                      : "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                  }`}
                >
                  {cita.estado === "completada" ? (
                    <>
                      <Archive className="w-3.5 h-3.5" /> Archivar
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" /> Eliminar
                    </>
                  )}
                </button>
              )}
            </>
          )}

          <a
            href={waLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-3 py-2 text-xs font-semibold"
          >
            <MessageCircle className="w-3.5 h-3.5" /> Chat
          </a>
        </div>
      </div>
    );
  }

  return (
    <section className="rounded-2xl bg-white border border-gray-200/80 shadow-xs overflow-hidden">
      {/* Cabecera limpia y botones más grandes y accesibles */}
      <div className="p-5 border-b border-gray-100 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-sans text-2xl font-bold text-ink">Agenda</h2>
          {readOnly && (
            <span className="rounded-full bg-gray-100 border border-gray-200 text-ink-muted text-xs font-bold px-3 py-1">
              Solo lectura
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { id: "proximas" as const, label: `Próximas (${upcomingCitas.length})` },
            { id: "hoy" as const, label: `Hoy (${todayCitas.length})` },
            { id: "calendario" as const, label: "Calendario" },
            { id: "todas" as const, label: `Todos (${allFilteredCitas.length})` },
          ].map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`rounded-xl px-4 py-3 text-center border text-sm font-bold transition-all ${
                  active
                    ? "bg-lumica-500 border-lumica-500 text-white shadow-pink"
                    : "bg-gray-50 border-gray-200 text-ink hover:border-lumica-300"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= VISTA 1: PRÓXIMAS ================= */}
      {mode === "proximas" && (
        <div className="p-4 sm:p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-sans text-base font-bold text-ink">Citas</h3>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-ink-muted">Filtro:</span>
              {(
                [
                  { id: "ambas", label: "Todos" },
                  { id: "confirmada", label: "Confirmado" },
                  { id: "pendiente", label: "Pendiente" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUpcomingFilter(f.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                    upcomingFilter === f.id
                      ? "bg-lumica-500 text-white shadow-xs"
                      : "bg-lumica-50 text-lumica-700 hover:bg-lumica-100"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {upcomingByDay.length === 0 ? (
            <div className="rounded-2xl bg-gray-50 border border-gray-100 p-8 text-center text-xs text-ink-muted">
              No tienes citas pendientes ni confirmadas en este filtro.
            </div>
          ) : (
            <div className="space-y-5">
              {upcomingByDay.map((group) => (
                <div key={group.fecha} className="space-y-2.5">
                  <div className="rounded-xl bg-lumica-50/80 border border-lumica-200/80 px-4 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CalendarIcon className="w-4 h-4 text-lumica-600 shrink-0" />
                      <span className="font-bold text-sm text-ink">
                        {capitalizeFirst(formatFriendlyDate(group.fecha))}
                      </span>
                    </div>
                    <span className="rounded-full bg-white border border-lumica-200 px-3 py-0.5 text-xs font-bold text-lumica-700">
                      {group.citas.length} {group.citas.length === 1 ? "cita" : "citas"}
                    </span>
                  </div>
                  <div className="space-y-2.5 pl-0 sm:pl-2">
                    {group.citas.map((c) => renderCitaCard(c, { showDayHeader: false }))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= VISTA 2: HOY ================= */}
      {mode === "hoy" && (
        <div className="p-4 sm:p-5 space-y-4">
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Jornada de hoy · {capitalizeFirst(formatFriendlyDate(todayISO))}
              </p>
              <p className="text-xs text-emerald-900 mt-0.5">
                {todayCitas.length === 0
                  ? "No hay citas registradas para hoy."
                  : todayPendingCount === 0
                  ? `¡Jornada lista! Las ${todayCitas.length} citas de hoy están completadas.`
                  : `Tienes ${todayPendingCount} cita(s) por terminar hoy (de ${todayCitas.length} en total).`}
              </p>
            </div>
            {!readOnly && todayPendingCount > 0 && (
              <button
                type="button"
                onClick={onCompleteAllToday}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" /> Marcar todas como completadas
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {todayCitas.map((c) => renderCitaCard(c, { showDayHeader: false }))}
          </div>
        </div>
      )}

      {/* ================= VISTA 3: CALENDARIO MENSUAL INTERACTIVO ================= */}
      {mode === "calendario" && (
        <div className="p-4 sm:p-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 rounded-2xl bg-lumica-50/40 border border-lumica-200/80 p-4">
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={prevMonth}
                  aria-label="Mes anterior"
                  className="w-8 h-8 rounded-full bg-white border border-lumica-200 hover:bg-lumica-500 hover:text-white text-lumica-600 flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <p className="font-serif font-bold text-base text-ink">
                  {MESES[calMonth]} {calYear}
                </p>
                <button
                  type="button"
                  onClick={nextMonth}
                  aria-label="Mes siguiente"
                  className="w-8 h-8 rounded-full bg-white border border-lumica-200 hover:bg-lumica-500 hover:text-white text-lumica-600 flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase text-ink-subtle mb-1.5">
                {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell, idx) => {
                  if (!cell.iso) return <div key={`empty-${idx}`} />;
                  const selected = selectedCalDate === cell.iso;
                  const isToday = cell.iso === todayISO;
                  const hasActive = (cell.activeCount ?? 0) > 0;
                  const hasCompleted = (cell.completedCount ?? 0) > 0;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedCalDate(cell.iso!)}
                      className={`relative rounded-xl py-2 px-1 text-center text-xs font-bold transition-all border ${
                        selected
                          ? "bg-lumica-500 border-lumica-500 text-white shadow-pink"
                          : isToday
                          ? "bg-white border-lumica-400 text-lumica-700"
                          : "bg-white border-transparent hover:border-lumica-200 text-ink"
                      }`}
                    >
                      <span>{cell.dayNum}</span>
                      <div className="mt-1 flex items-center justify-center gap-0.5 h-1.5">
                        {cell.isBlockedFull && (
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        )}
                        {hasActive && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              selected ? "bg-white" : "bg-lumica-500"
                            }`}
                          />
                        )}
                        {hasCompleted && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              selected ? "bg-emerald-200" : "bg-emerald-500"
                            }`}
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 pt-2.5 border-t border-lumica-200/60 flex flex-wrap items-center gap-3 text-[10px] text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-lumica-500" /> Por atender
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Completadas
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-rose-500" /> Bloqueado
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3.5">
              <div className="rounded-2xl bg-lumica-50/70 border border-lumica-200 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-lumica-600">
                      Detalle de jornada · {formatChileanDate(selectedCalDate)}
                    </p>
                    <h3 className="font-serif text-xl font-bold text-ink">
                      {capitalizeFirst(formatFriendlyDate(selectedCalDate))}
                    </h3>
                  </div>
                  {selectedDayInfo.isFullBlocked && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 text-white text-[11px] font-bold px-3 py-1">
                      <Lock className="w-3 h-3" /> DÍA BLOQUEADO
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                  <div className="rounded-xl bg-white border border-lumica-100 p-3">
                    <p className="text-[11px] text-ink-subtle">Horario del salón ese día</p>
                    <p className="font-bold text-ink mt-0.5">
                      {selectedDayInfo.isFullBlocked
                        ? "Cerrado (bloqueo día completo)"
                        : selectedDayInfo.horario?.activo
                        ? `${selectedDayInfo.horario.hora_inicio} a ${selectedDayInfo.horario.hora_fin} hrs`
                        : "Cerrado habitualmente"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white border border-lumica-100 p-3">
                    <p className="text-[11px] text-ink-subtle">Horario real con clientas</p>
                    <p className="font-bold text-lumica-700 mt-0.5">
                      {selectedDayInfo.primeraCita && selectedDayInfo.ultimaCitaFin
                        ? `De ${selectedDayInfo.primeraCita} hasta las ${selectedDayInfo.ultimaCitaFin} hrs (${selectedDayInfo.nonCanceledCount})`
                        : "Sin citas agendadas este día"}
                    </p>
                  </div>
                </div>
              </div>

              {selectedDayInfo.dayCitas.length === 0 ? (
                <div className="rounded-2xl bg-gray-50 border border-gray-100 p-6 text-center text-xs text-ink-muted">
                  No hay citas para el {capitalizeFirst(formatFriendlyDate(selectedCalDate))}.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {selectedDayInfo.dayCitas.map((c) =>
                    renderCitaCard(c, { showDayHeader: false })
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= VISTA 4: TODAS (CON LIMPIEZA SEGURA A LARGO PLAZO Y PAGINACIÓN) ================= */}
      {mode === "todas" && (
        <div className="p-4 sm:p-5 space-y-4">
          {/* Barra de limpieza rápida para mantener la lista liviana a largo plazo (oculta en modo solo lectura) */}
          {!readOnly && (
          <div className="rounded-2xl bg-gray-50 border border-gray-200/80 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-ink">
                Limpieza rápida del listado{" "}
                <span className="font-normal text-ink-muted">
                  (Pendientes y Confirmadas protegidas · tus Estadísticas y Excel no se pierden)
                </span>
              </p>
              {cleanupCounts.archivadas > 0 && (
                <button
                  type="button"
                  onClick={() => setShowArchived((v) => !v)}
                  className="text-[11px] font-bold text-lumica-600 hover:underline"
                >
                  {showArchived
                    ? "Ocultar archivadas"
                    : `Ver archivadas (${cleanupCounts.archivadas})`}
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={cleanupCounts.completadasVisibles === 0}
                onClick={onArchiveCompleted}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-emerald-50 disabled:opacity-45 border border-emerald-200 text-emerald-800 text-xs font-bold px-3 py-2 transition-colors"
              >
                <Archive className="w-3.5 h-3.5" />
                Limpiar completadas ({cleanupCounts.completadasVisibles})
              </button>

              <button
                type="button"
                disabled={cleanupCounts.canceladas === 0}
                onClick={onPurgeCanceladas}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-rose-50 disabled:opacity-45 border border-rose-200 text-rose-700 text-xs font-bold px-3 py-2 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpiar canceladas ({cleanupCounts.canceladas})
              </button>

              <button
                type="button"
                disabled={cleanupCounts.noShow === 0}
                onClick={onPurgeNoShow}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-rose-50 disabled:opacity-45 border border-rose-200 text-rose-700 text-xs font-bold px-3 py-2 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpiar no asistió ({cleanupCounts.noShow})
              </button>
            </div>
          </div>
          )}

          {/* Filtros por estado */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "todas", label: "Todas" },
                { id: "confirmada", label: "Confirmadas" },
                { id: "pendiente", label: "Pendientes" },
                { id: "completada", label: "Completadas" },
                { id: "cancelada", label: "Canceladas" },
                { id: "no_show", label: "No asistió" },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setAllStatusFilter(st.id);
                  setVisibleLimit(12);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  allStatusFilter === st.id
                    ? "bg-lumica-500 text-white"
                    : "bg-gray-100 text-ink-muted hover:bg-lumica-50"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {allFilteredCitas.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-muted">
              Listado limpio — no hay citas visibles en este filtro.
            </p>
          ) : (
            <>
              <div className="space-y-2.5">
                {allFilteredCitas
                  .slice(0, visibleLimit)
                  .map((c) => renderCitaCard(c, { showDayHeader: true, showCleanAction: true }))}
              </div>

              {allFilteredCitas.length > visibleLimit && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 15)}
                    className="rounded-xl border border-lumica-200 bg-lumica-50 hover:bg-lumica-100 text-lumica-700 text-xs font-bold px-5 py-2.5"
                  >
                    Mostrar más citas ({allFilteredCitas.length - visibleLimit} restantes)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
