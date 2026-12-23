"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Lock,
  LogOut,
  MessageCircle,
  Trash2,
  XCircle,
} from "lucide-react";
import { LumicaWordmark } from "./LumicaCrest";
import { ConfirmActionModal, ConfirmDialogState } from "./ConfirmActionModal";
import {
  Cita,
  EstadoCita,
  HORARIOS_DEFAULT,
  Profesional,
  formatCLP,
} from "@/lib/data";
import {
  addDays,
  buildWhatsAppCancellationLink,
  formatChileanDate,
  formatFriendlyDate,
  formatLocalDateISO,
} from "@/lib/booking-engine";
import {
  DemoStoreState,
  addHelperBloqueo,
  cancelCitaWithNotification,
  loadDemoState,
  saveDemoState,
  updateCitaStatus,
  updateHelperHorarios,
} from "@/lib/demo-store";

interface HelperDashboardProps {
  helper: Profesional;
  store: DemoStoreState;
  onUpdate: (next: DemoStoreState) => void;
  onLogout: () => void;
}

export function HelperDashboard({
  helper,
  store,
  onUpdate,
  onLogout,
}: HelperDashboardProps) {
  const [tab, setTab] = useState<"citas" | "horario">("citas");
  const [toast, setToast] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  // Bloqueo propio del ayudante (Día completo o Rango horario)
  const [blockMode, setBlockMode] = useState<"dia_completo" | "rango">("dia_completo");
  const [blockDia, setBlockDia] = useState("25");
  const [blockMes, setBlockMes] = useState("12");
  const [blockAnio, setBlockAnio] = useState(String(new Date().getFullYear()));
  const [blockStart, setBlockStart] = useState("13:00");
  const [blockEnd, setBlockEnd] = useState("15:00");
  const [blockMotivo, setBlockMotivo] = useState("");
  const [canceledWa, setCanceledWa] = useState<{ nombre: string; waLink: string } | null>(null);

  const todayISO = useMemo(() => formatLocalDateISO(new Date()), []);
  const tomorrowISO = useMemo(() => formatLocalDateISO(addDays(new Date(), 1)), []);

  const currentProf =
    store.profesionales.find((p) => p.id === helper.id) ?? helper;
  const myHorarios = currentProf.horariosPropios ?? HORARIOS_DEFAULT;

  const myCitas = useMemo(() => {
    return store.citas
      .filter(
        (c) =>
          c.profesional_id === currentProf.id ||
          c.profesional_nombre.toLowerCase() === currentProf.nombre.toLowerCase()
      )
      .sort((a, b) =>
        `${a.fecha_local} ${a.hora_inicio_local}`.localeCompare(
          `${b.fecha_local} ${b.hora_inicio_local}`
        )
      );
  }, [store.citas, currentProf]);

  const myUpcoming = useMemo(
    () =>
      myCitas.filter(
        (c) =>
          c.fecha_local >= todayISO &&
          (c.estado === "pendiente" || c.estado === "confirmada")
      ),
    [myCitas, todayISO]
  );

  const myTodayCount = myCitas.filter(
    (c) => c.fecha_local === todayISO && c.estado !== "cancelada"
  ).length;
  const myTomorrowCount = myCitas.filter(
    (c) => c.fecha_local === tomorrowISO && c.estado !== "cancelada"
  ).length;

  const myBloqueos = useMemo(
    () => store.bloqueos.filter((b) => b.profesional_id === currentProf.id),
    [store.bloqueos, currentProf.id]
  );

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  function handleToggleDay(diaSemana: number) {
    const nextHorarios = myHorarios.map((h) =>
      h.dia_semana === diaSemana ? { ...h, activo: !h.activo } : h
    );
    onUpdate(updateHelperHorarios(currentProf.id, nextHorarios));
    showToast("Tu disponibilidad semanal fue actualizada.");
  }

  function handleChangeHour(diaSemana: number, field: "hora_inicio" | "hora_fin", val: string) {
    const nextHorarios = myHorarios.map((h) =>
      h.dia_semana === diaSemana ? { ...h, [field]: val } : h
    );
    onUpdate(updateHelperHorarios(currentProf.id, nextHorarios));
  }

  function handleAddMyBlock(e: React.FormEvent) {
    e.preventDefault();
    const d = Math.min(31, Math.max(1, Number(blockDia) || 1));
    const m = Math.min(12, Math.max(1, Number(blockMes) || 1));
    const y = Math.max(2025, Number(blockAnio) || new Date().getFullYear());
    const isoDate = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

    const esCompleto = blockMode === "dia_completo";
    const hInicio = esCompleto ? "00:00" : blockStart;
    const hFin = esCompleto ? "23:59" : blockEnd;

    onUpdate(
      addHelperBloqueo(currentProf.id, {
        fecha_local: isoDate,
        diaCompleto: esCompleto,
        hora_inicio: hInicio,
        hora_fin: hFin,
        motivo: blockMotivo,
      })
    );
    setBlockMotivo("");
    showToast(
      esCompleto
        ? `Día ${formatChileanDate(isoDate)} bloqueado en tu agenda.`
        : `Horario ${hInicio}-${hFin} bloqueado el ${formatChileanDate(isoDate)}.`
    );
  }

  function handleDeleteBlock(id: string) {
    setConfirmDialog({
      title: "¿Quitar bloqueo?",
      message: "Volverás a aparecer disponible en ese horario para las clientas. ¿Confirmas?",
      variant: "danger",
      confirmLabel: "Sí, quitar",
      onConfirm: () => {
        const latest = loadDemoState();
        const next = { ...latest, bloqueos: latest.bloqueos.filter((b) => b.id !== id) };
        saveDemoState(next);
        onUpdate(next);
        showToast("Bloqueo eliminado.");
      },
    });
  }

  function handleCancelMyCita(cita: Cita) {
    const srvName =
      store.servicios.find((s) => s.id === cita.servicio_id)?.nombre ?? "Servicio";
    setConfirmDialog({
      title: `¿Cancelar cita de ${cita.cliente_nombre}?`,
      message: `Se cancelará tu atención del ${formatChileanDate(cita.fecha_local)} a las ${cita.hora_inicio_local} hrs y podrás avisarle por WhatsApp. ¿Confirmas?`,
      variant: "danger",
      confirmLabel: "Sí, cancelar cita",
      onConfirm: () => {
        const motivo = `Tu especialista (${currentProf.nombre}) no podrá atender en ese horario. Con gusto reagendamos.`;
        const next = cancelCitaWithNotification(cita.id, motivo);
        onUpdate(next);
        setCanceledWa({
          nombre: cita.cliente_nombre,
          waLink: buildWhatsAppCancellationLink(cita, srvName, motivo),
        });
        showToast("Cita cancelada.");
      },
    });
  }

  return (
    <div className="min-h-screen bg-[#F8F9FB] pb-16">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/">
              <LumicaWordmark size="sm" />
            </Link>
            <div className="border-l border-gray-200 pl-3">
              <p className="text-xs font-bold text-ink leading-tight">{currentProf.nombre}</p>
              <p className="text-[11px] text-lumica-600 font-semibold">
                Acceso Ayudante · Solo mi horario
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 hover:bg-rose-50 hover:text-rose-600 text-xs font-semibold px-3 py-2 text-ink-muted"
          >
            <LogOut className="w-3.5 h-3.5" /> Salir
          </button>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl bg-ink text-white text-xs sm:text-sm font-medium px-5 py-3 shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-lumica-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 pt-6 space-y-5">
        {/* Resumen rápido + aviso de permisos */}
        <div className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-lumica-50 border border-lumica-200 text-lumica-700 text-[11px] font-bold px-2.5 py-0.5">
              <Lock className="w-3 h-3" /> Panel de Especialista
            </span>
            <h1 className="mt-1.5 font-sans text-2xl font-bold text-ink">
              Hola, {currentProf.nombre.split(" ")[0]}
            </h1>
            <p className="text-xs text-ink-muted">
              Hoy: <strong>{myTodayCount}</strong> citas · Mañana: <strong>{myTomorrowCount}</strong>{" "}
              citas · Solo gestionas tu agenda y tus bloqueos.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTab("citas")}
              className={`rounded-xl px-4 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                tab === "citas"
                  ? "bg-lumica-500 text-white shadow-pink"
                  : "bg-gray-50 border border-gray-200 text-ink"
              }`}
            >
              <CalendarDays className="w-4 h-4" /> Mis Citas ({myUpcoming.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("horario")}
              className={`rounded-xl px-4 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                tab === "horario"
                  ? "bg-lumica-500 text-white shadow-pink"
                  : "bg-gray-50 border border-gray-200 text-ink"
              }`}
            >
              <Clock className="w-4 h-4" /> Mi Horario
            </button>
          </div>
        </div>

        {canceledWa && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold text-rose-800">
              Cita de {canceledWa.nombre} cancelada. Avisa a la clienta:
            </p>
            <div className="flex items-center gap-2">
              <a
                href={canceledWa.waLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-4 py-2"
              >
                <MessageCircle className="w-4 h-4" /> Avisar por WhatsApp
              </a>
              <button
                type="button"
                onClick={() => setCanceledWa(null)}
                className="text-xs font-semibold text-ink-muted px-2"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 1: MIS CITAS ================= */}
        {tab === "citas" && (
          <section className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs space-y-4">
            <h2 className="font-sans text-lg font-bold text-ink">
              Mis próximas atenciones ({myUpcoming.length})
            </h2>

            {myUpcoming.length === 0 ? (
              <p className="rounded-xl bg-gray-50 border border-gray-200 p-6 text-center text-xs text-ink-muted">
                No tienes citas pendientes ni confirmadas próximas.
              </p>
            ) : (
              <div className="space-y-3">
                {myUpcoming.map((c) => {
                  const srv = store.servicios.find((s) => s.id === c.servicio_id);
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl border border-gray-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-bold text-lumica-600 capitalize">
                          {formatFriendlyDate(c.fecha_local)} · {c.hora_inicio_local} -{" "}
                          {c.hora_fin_local} hrs
                        </p>
                        <p className="font-bold text-sm text-ink mt-0.5">
                          {c.cliente_nombre}{" "}
                          <span className="font-normal text-ink-muted">· {c.cliente_telefono}</span>
                        </p>
                        <p className="text-xs text-ink-muted">
                          {srv?.nombre ?? "Servicio"} · {formatCLP(c.precio_cobrado)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={c.estado}
                          onChange={(e) =>
                            onUpdate(updateCitaStatus(c.id, e.target.value as EstadoCita))
                          }
                          className="rounded-xl border border-lumica-200 bg-lumica-50 text-lumica-700 text-xs font-bold px-3 py-2"
                        >
                          <option value="pendiente">Pendiente</option>
                          <option value="confirmada">Confirmada</option>
                          <option value="completada">Completada</option>
                          <option value="no_show">No asistió</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleCancelMyCita(c)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold px-3 py-2"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancelar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ================= TAB 2: MI HORARIO Y BLOQUEOS PROPIOS ================= */}
        {tab === "horario" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
            {/* Días y horas que trabaja (segundo en móvil, primero en desktop) */}
            <section className="order-2 md:order-1 rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs space-y-3">
              <h2 className="font-sans text-lg font-bold text-ink">Atención semanal</h2>
              <div className="space-y-2">
                {myHorarios.map((h) => (
                  <div
                    key={h.dia_semana}
                    className="rounded-xl border border-gray-200/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <label className="inline-flex items-center gap-2 font-bold text-ink cursor-pointer min-w-[110px]">
                      <input
                        type="checkbox"
                        checked={h.activo}
                        onChange={() => handleToggleDay(h.dia_semana)}
                        className="accent-lumica-500 w-4 h-4"
                      />
                      {h.nombreDia}
                    </label>
                    {h.activo ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          value={h.hora_inicio}
                          onChange={(e) =>
                            handleChangeHour(h.dia_semana, "hora_inicio", e.target.value)
                          }
                          className="rounded-lg border border-gray-200 px-2 py-1 text-xs font-semibold"
                        />
                        <span className="text-ink-subtle">a</span>
                        <input
                          type="time"
                          value={h.hora_fin}
                          onChange={(e) =>
                            handleChangeHour(h.dia_semana, "hora_fin", e.target.value)
                          }
                          className="rounded-lg border border-gray-200 px-2 py-1 text-xs font-semibold"
                        />
                      </div>
                    ) : (
                      <span className="text-ink-subtle font-semibold">Libre / No trabajo</span>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Bloquear día completo o rango propio (primero en móvil) */}
            <section className="order-1 md:order-2 rounded-2xl bg-white border border-lumica-200/90 p-5 shadow-xs space-y-4">
              <h2 className="font-sans text-lg font-bold text-ink">
                Bloqueo de horario
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBlockMode("dia_completo")}
                  className={`rounded-xl py-2.5 text-xs font-bold ${
                    blockMode === "dia_completo"
                      ? "bg-lumica-500 text-white shadow-pink"
                      : "bg-gray-50 border border-gray-200 text-ink"
                  }`}
                >
                  Bloquear día completo
                </button>
                <button
                  type="button"
                  onClick={() => setBlockMode("rango")}
                  className={`rounded-xl py-2.5 text-xs font-bold ${
                    blockMode === "rango"
                      ? "bg-lumica-500 text-white shadow-pink"
                      : "bg-gray-50 border border-gray-200 text-ink"
                  }`}
                >
                  Bloquear rango horario
                </button>
              </div>

              <form onSubmit={handleAddMyBlock} className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-ink mb-1">Día</label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={blockDia}
                      onChange={(e) => setBlockDia(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Mes</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={blockMes}
                      onChange={(e) => setBlockMes(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Año</label>
                    <input
                      type="number"
                      min={2025}
                      value={blockAnio}
                      onChange={(e) => setBlockAnio(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-bold"
                    />
                  </div>
                </div>

                {blockMode === "rango" && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-ink mb-1">Desde</label>
                      <input
                        type="time"
                        value={blockStart}
                        onChange={(e) => setBlockStart(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Hasta</label>
                      <input
                        type="time"
                        value={blockEnd}
                        onChange={(e) => setBlockEnd(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                )}

                <input
                  type="text"
                  value={blockMotivo}
                  onChange={(e) => setBlockMotivo(e.target.value)}
                  placeholder="Motivo (opcional)"
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
                />

                <button
                  type="submit"
                  className="w-full sm:w-auto rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold px-6 py-2.5 shadow-pink"
                >
                  Guardar bloqueo en mi horario
                </button>
              </form>

              {myBloqueos.length > 0 && (
                <div className="pt-3 border-t border-gray-100 space-y-2">
                  <p className="text-xs font-bold text-ink">Mis bloqueos activos</p>
                  {myBloqueos.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl bg-lumica-50/70 border border-lumica-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-ink">
                          {formatChileanDate(b.fecha_local)} ·{" "}
                          {b.diaCompleto ? "Día completo" : `${b.hora_inicio} - ${b.hora_fin} hrs`}
                        </p>
                        {b.motivo && <p className="text-ink-muted">{b.motivo}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteBlock(b.id)}
                        className="rounded-lg border border-rose-200 bg-white text-rose-600 p-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <ConfirmActionModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
}
