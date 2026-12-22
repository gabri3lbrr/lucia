"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Download,
  FileSpreadsheet,
  Printer,
  Sparkles,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { Cita, SERVICIOS_LUMICA, Servicio, formatCLP } from "@/lib/data";
import {
  addDays,
  formatChileanDate,
  formatLocalDateISO,
  parseLocalDate,
} from "@/lib/booking-engine";

interface AdminStatsPanelProps {
  citas: Cita[];
  servicios?: Servicio[];
}

type PeriodMode = "semana" | "mes" | "anio";

const MESES_NOMBRES = [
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

function escapeCsvCell(val: string | number): string {
  const str = String(val ?? "");
  if (str.includes(";") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadExcelCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  // BOM UTF-8 (\uFEFF) + separador ';' para abrir directo con columnas y tildes perfectas en Excel español
  const lines = [
    headers.map(escapeCsvCell).join(";"),
    ...rows.map((r) => r.map(escapeCsvCell).join(";")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function AdminStatsPanel({ citas, servicios }: AdminStatsPanelProps) {
  const catalog = servicios && servicios.length > 0 ? servicios : SERVICIOS_LUMICA;
  const now = useMemo(() => new Date(), []);
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const [periodMode, setPeriodMode] = useState<PeriodMode>("mes");
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);
  const [selectedYear, setSelectedYear] = useState<string>(String(now.getFullYear()));

  // Meses disponibles en los datos
  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonthKey]);
    for (const c of citas) {
      if (c.fecha_local && c.fecha_local.length >= 7) {
        set.add(c.fecha_local.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [citas, currentMonthKey]);

  // Citas filtradas según el período elegido
  const filteredCitas = useMemo(() => {
    if (periodMode === "semana") {
      const startIso = formatLocalDateISO(addDays(now, -3));
      const endIso = formatLocalDateISO(addDays(now, 4));
      return citas.filter((c) => c.fecha_local >= startIso && c.fecha_local <= endIso);
    }
    if (periodMode === "mes") {
      return citas.filter((c) => c.fecha_local.startsWith(selectedMonth));
    }
    return citas.filter((c) => c.fecha_local.startsWith(selectedYear));
  }, [citas, periodMode, selectedMonth, selectedYear, now]);

  const periodLabel = useMemo(() => {
    if (periodMode === "semana") return "Esta semana";
    if (periodMode === "mes") {
      const [y, m] = selectedMonth.split("-").map(Number);
      return `${MESES_NOMBRES[(m || 1) - 1]} ${y}`;
    }
    return `Año ${selectedYear}`;
  }, [periodMode, selectedMonth, selectedYear]);

  const stats = useMemo(() => {
    const completadas = filteredCitas.filter((c) => c.estado === "completada");
    const proyectadas = filteredCitas.filter(
      (c) => c.estado === "confirmada" || c.estado === "pendiente"
    );
    const noShow = filteredCitas.filter((c) => c.estado === "no_show");
    const canceladas = filteredCitas.filter((c) => c.estado === "cancelada");

    const ingresosReales = completadas.reduce((acc, c) => acc + c.precio_cobrado, 0);
    const ingresosProyectados = proyectadas.reduce((acc, c) => acc + c.precio_cobrado, 0);
    const canceledList = [...canceladas, ...noShow].sort((a, b) =>
      `${b.fecha_local} ${b.hora_inicio_local}`.localeCompare(
        `${a.fecha_local} ${a.hora_inicio_local}`
      )
    );
    const montoCancelado = canceledList.reduce((acc, c) => acc + c.precio_cobrado, 0);
    const tasaCancelados = Math.round(
      (canceledList.length / Math.max(1, filteredCitas.length)) * 100
    );

    // Ranking de servicios
    const serviceMap = new Map<
      string,
      {
        nombre: string;
        count: number;
        completadas: number;
        canceladas: number;
        revenueReal: number;
        revenueProj: number;
      }
    >();

    for (const c of filteredCitas) {
      const srv = catalog.find((s) => s.id === c.servicio_id);
      const nombre = srv?.nombre ?? c.servicio_id;
      const prev = serviceMap.get(c.servicio_id) ?? {
        nombre,
        count: 0,
        completadas: 0,
        canceladas: 0,
        revenueReal: 0,
        revenueProj: 0,
      };
      prev.count += 1;
      if (c.estado === "completada") {
        prev.completadas += 1;
        prev.revenueReal += c.precio_cobrado;
      } else if (c.estado === "confirmada" || c.estado === "pendiente") {
        prev.revenueProj += c.precio_cobrado;
      } else {
        prev.canceladas += 1;
      }
      serviceMap.set(c.servicio_id, prev);
    }

    const rankingAll = Array.from(serviceMap.values()).sort(
      (a, b) => b.revenueReal + b.revenueProj - (a.revenueReal + a.revenueProj)
    );
    const ranking = rankingAll.slice(0, 8);
    const maxRevenue = Math.max(1, ...ranking.map((r) => r.revenueReal + r.revenueProj));

    // Resumen mensual del año (para tabla + Excel anual)
    const monthlyMap = new Map<
      string,
      { mesKey: string; label: string; total: number; completadas: number; canceladas: number; real: number; proj: number }
    >();
    for (const c of citas) {
      if (!c.fecha_local.startsWith(selectedYear)) continue;
      const key = c.fecha_local.slice(0, 7);
      const [y, m] = key.split("-").map(Number);
      const prev = monthlyMap.get(key) ?? {
        mesKey: key,
        label: `${MESES_NOMBRES[(m || 1) - 1]} ${y}`,
        total: 0,
        completadas: 0,
        canceladas: 0,
        real: 0,
        proj: 0,
      };
      prev.total += 1;
      if (c.estado === "completada") {
        prev.completadas += 1;
        prev.real += c.precio_cobrado;
      } else if (c.estado === "confirmada" || c.estado === "pendiente") {
        prev.proj += c.precio_cobrado;
      } else {
        prev.canceladas += 1;
      }
      monthlyMap.set(key, prev);
    }
    const monthlySummary = Array.from(monthlyMap.values()).sort((a, b) =>
      b.mesKey.localeCompare(a.mesKey)
    );

    // Mapa de horas peak
    const dias = [
      { idx: 1, label: "Lun" },
      { idx: 2, label: "Mar" },
      { idx: 3, label: "Mié" },
      { idx: 4, label: "Jue" },
      { idx: 5, label: "Vie" },
      { idx: 6, label: "Sáb" },
    ];
    const bloques = [
      { key: "manana", label: "08:30 - 11:30", minH: 8, maxH: 11 },
      { key: "mediodia", label: "11:30 - 14:30", minH: 11, maxH: 14 },
      { key: "tarde", label: "14:30 - 17:30", minH: 14, maxH: 17 },
      { key: "noche", label: "17:30 - 20:00", minH: 17, maxH: 21 },
    ];

    const heatmap: Record<string, number> = {};
    let maxHeat = 1;
    for (const c of filteredCitas) {
      if (c.estado === "cancelada") continue;
      const dayIdx = parseLocalDate(c.fecha_local).getDay();
      const hour = Number(c.hora_inicio_local.split(":")[0]);
      const block = bloques.find((b) => hour >= b.minH && hour < b.maxH) ?? bloques[0];
      const cellKey = `${dayIdx}-${block.key}`;
      heatmap[cellKey] = (heatmap[cellKey] ?? 0) + 1;
      if (heatmap[cellKey] > maxHeat) maxHeat = heatmap[cellKey];
    }

    const total = Math.max(1, filteredCitas.length);
    const statusBreakdown = [
      { label: "Completadas", count: completadas.length, color: "bg-emerald-500" },
      {
        label: "Confirmadas",
        count: filteredCitas.filter((c) => c.estado === "confirmada").length,
        color: "bg-lumica-500",
      },
      {
        label: "Pendientes",
        count: filteredCitas.filter((c) => c.estado === "pendiente").length,
        color: "bg-amber-400",
      },
      { label: "Canceladas", count: canceladas.length, color: "bg-gray-400" },
      { label: "No asistió", count: noShow.length, color: "bg-rose-500" },
    ];

    return {
      ingresosReales,
      ingresosProyectados,
      completadasCount: completadas.length,
      proyectadasCount: proyectadas.length,
      canceladasCount: canceladas.length,
      noShowCount: noShow.length,
      canceledList,
      montoCancelado,
      tasaCancelados,
      ranking,
      rankingAll,
      maxRevenue,
      monthlySummary,
      dias,
      bloques,
      heatmap,
      maxHeat,
      statusBreakdown,
      total,
    };
  }, [filteredCitas, citas, catalog, selectedYear]);

  function handleExportVentasExcel() {
    const slug = periodLabel.toLowerCase().replace(/\s+/g, "-");
    const headers = [
      "ID Cita",
      "Fecha",
      "Hora Inicio",
      "Hora Fin",
      "Clienta",
      "Teléfono",
      "Servicio",
      "Duración (min)",
      "Precio Cobrado (CLP)",
      "Cupón",
      "Estado",
    ];
    const rows = filteredCitas
      .slice()
      .sort((a, b) => `${a.fecha_local} ${a.hora_inicio_local}`.localeCompare(`${b.fecha_local} ${b.hora_inicio_local}`))
      .map((c) => {
        const srv = catalog.find((s) => s.id === c.servicio_id);
        return [
          c.id,
          c.fecha_local,
          c.hora_inicio_local,
          c.hora_fin_local,
          c.cliente_nombre,
          c.cliente_telefono,
          srv?.nombre ?? c.servicio_id,
          srv?.duracion_min ?? 60,
          c.precio_cobrado,
          c.codigo_promo ?? "",
          c.estado,
        ];
      });
    downloadExcelCsv(`lumica-ventas-${slug}.csv`, headers, rows);
  }

  function handleExportServiciosExcel() {
    const slug = periodLabel.toLowerCase().replace(/\s+/g, "-");
    const headers = [
      "Servicio",
      "Total Reservas",
      "Completadas",
      "Canceladas / No-show",
      "Ingresos Reales (CLP)",
      "Ingresos Proyectados (CLP)",
      "Total Período (CLP)",
    ];
    const rows = stats.rankingAll.map((r) => [
      r.nombre,
      r.count,
      r.completadas,
      r.canceladas,
      r.revenueReal,
      r.revenueProj,
      r.revenueReal + r.revenueProj,
    ]);
    downloadExcelCsv(`lumica-servicios-${slug}.csv`, headers, rows);
  }

  function handleExportAnualExcel() {
    const headers = [
      "Mes",
      "Total Citas",
      "Completadas",
      "Canceladas / No-show",
      "Ingresos Reales (CLP)",
      "Ingresos Proyectados (CLP)",
      "Ticket Promedio Real (CLP)",
    ];
    const rows = stats.monthlySummary.map((m) => [
      m.label,
      m.total,
      m.completadas,
      m.canceladas,
      m.real,
      m.proj,
      m.completadas > 0 ? Math.round(m.real / m.completadas) : 0,
    ]);
    downloadExcelCsv(`lumica-resumen-mensual-${selectedYear}.csv`, headers, rows);
  }

  const totalBar = Math.max(1, stats.ingresosReales + stats.ingresosProyectados);
  const realPct = Math.round((stats.ingresosReales / totalBar) * 100);
  const projPct = 100 - realPct;

  return (
    <div className="space-y-6">
      {/* Barra de Filtro de Período + Descarga Excel / Imprimir */}
      <div className="rounded-2xl bg-white border border-lumica-200/80 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink mr-1">
            <Calendar className="w-4 h-4 text-lumica-500" /> Período:
          </span>
          {(
            [
              { id: "semana", label: "Esta semana" },
              { id: "mes", label: "Por mes" },
              { id: "anio", label: "Año completo" },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriodMode(p.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
                periodMode === p.id
                  ? "bg-lumica-500 text-white shadow-sm"
                  : "bg-gray-100 text-ink-muted hover:bg-lumica-50 hover:text-lumica-600"
              }`}
            >
              {p.label}
            </button>
          ))}

          {periodMode === "mes" && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-xl border border-lumica-200 bg-lumica-50/50 px-3 py-1.5 text-xs font-semibold text-ink outline-none"
            >
              {availableMonths.map((mk) => {
                const [y, m] = mk.split("-").map(Number);
                return (
                  <option key={mk} value={mk}>
                    {MESES_NOMBRES[(m || 1) - 1]} {y}
                  </option>
                );
              })}
            </select>
          )}

          {periodMode === "anio" && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="rounded-xl border border-lumica-200 bg-lumica-50/50 px-3 py-1.5 text-xs font-semibold text-ink outline-none"
            >
              <option value={String(now.getFullYear())}>{now.getFullYear()}</option>
            </select>
          )}
        </div>

        {/* Botones de Descarga Excel y PDF */}
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleExportVentasExcel}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 shadow-xs transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Excel Ventas ({periodLabel})
          </button>
          <button
            type="button"
            onClick={handleExportServiciosExcel}
            className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-semibold px-3.5 py-2 shadow-pink transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Excel Servicios
          </button>
          <button
            type="button"
            onClick={handleExportAnualExcel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 hover:border-lumica-300 bg-white text-ink text-xs font-semibold px-3 py-2 transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Excel Mensual {selectedYear}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 hover:border-lumica-300 bg-white text-ink text-xs font-semibold px-3 py-2 transition-all"
          >
            <Printer className="w-3.5 h-3.5 text-lumica-500" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {/* Resumen KPI principal de Estadísticas (Pagados ↑ al completar / Proyectados ↓ / Cancelados) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
            <span>Ingresos pagados</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold text-emerald-700">
            {formatCLP(stats.ingresosReales)}
          </p>
          <p className="mt-1 text-[11px] text-emerald-800/80">
            {stats.completadasCount}{" "}
            {stats.completadasCount === 1 ? "cita completada" : "citas completadas"} · sube al
            completar citas
          </p>
        </div>

        <div className="rounded-2xl bg-lumica-50 border border-lumica-200/90 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-bold text-lumica-700">
            <span>Ingresos proyectados</span>
            <Sparkles className="w-4 h-4 text-lumica-500" />
          </div>
          <p className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold text-lumica-600">
            {formatCLP(stats.ingresosProyectados)}
          </p>
          <p className="mt-1 text-[11px] text-lumica-700/80">
            {stats.proyectadasCount} en agenda · baja automáticamente al completar o cancelar
          </p>
        </div>

        <div className="rounded-2xl bg-rose-50/80 border border-rose-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-bold text-rose-800">
            <span>Cancelados / No asistió</span>
            <XCircle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold text-rose-700">
            {stats.canceledList.length}{" "}
            <span className="text-base font-sans font-bold text-rose-500">
              ({stats.tasaCancelados}%)
            </span>
          </p>
          <p className="mt-1 text-[11px] text-rose-800/80">
            {stats.canceladasCount} canceladas · {stats.noShowCount} no asistió ·{" "}
            {formatCLP(stats.montoCancelado)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Ingresos Pagados vs Proyectados */}
        <div className="lg:col-span-6 rounded-2xl bg-white border border-gray-200/80 p-6 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
            FACTURACIÓN · {periodLabel.toUpperCase()}
          </p>
          <h3 className="mt-1 font-serif text-xl font-bold text-ink">
            Ingresos pagados vs. proyectados
          </h3>
          <p className="text-xs text-ink-muted mt-1">
            Al marcar una cita como <strong>Completada</strong> en tu Agenda, su monto sube en
            Ingresos pagados y baja de Proyectados.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-4">
              <p className="text-xs font-medium text-emerald-800">Ingresos pagados</p>
              <p className="mt-1 font-serif text-2xl font-bold text-emerald-700">
                {formatCLP(stats.ingresosReales)}
              </p>
            </div>
            <div className="rounded-2xl bg-lumica-50 border border-lumica-200/80 p-4">
              <p className="text-xs font-medium text-lumica-700">Ingresos proyectados</p>
              <p className="mt-1 font-serif text-2xl font-bold text-lumica-600">
                {formatCLP(stats.ingresosProyectados)}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <span className="text-emerald-700">Pagados {realPct}%</span>
              <span className="text-lumica-600">Proyectado {projPct}%</span>
            </div>
            <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-gray-100">
              <div
                className="bg-emerald-500 transition-all duration-500"
                style={{ width: `${realPct}%` }}
              />
              <div
                className="bg-lumica-500 transition-all duration-500"
                style={{ width: `${projPct}%` }}
              />
            </div>
          </div>

          {/* Distribución de estados */}
          <div className="mt-6 pt-5 border-t border-gray-100">
            <p className="text-xs font-bold text-ink mb-3">Distribución por estado</p>
            <div className="space-y-2">
              {stats.statusBreakdown.map((st) => {
                const pct = Math.round((st.count / stats.total) * 100);
                return (
                  <div key={st.label} className="flex items-center gap-3 text-xs">
                    <span className="w-24 text-ink-muted">{st.label}</span>
                    <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div className={`h-full ${st.color}`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-16 text-right font-semibold text-ink">
                      {st.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Ranking de servicios */}
        <div className="lg:col-span-6 rounded-2xl bg-white border border-gray-200/80 p-6 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
            TOP SERVICIOS · {periodLabel.toUpperCase()}
          </p>
          <h3 className="mt-1 font-serif text-xl font-bold text-ink">
            Ranking por facturación y demanda
          </h3>
          <p className="text-xs text-ink-muted mt-1">
            Incluye descargas a Excel por servicio con el botón superior.
          </p>

          <div className="mt-6 space-y-4">
            {stats.ranking.length === 0 ? (
              <p className="text-xs text-ink-muted">Sin citas registradas en este período.</p>
            ) : (
              stats.ranking.map((item, idx) => {
                const totalSrv = item.revenueReal + item.revenueProj;
                const widthPct = Math.round((totalSrv / stats.maxRevenue) * 100);
                return (
                  <div key={item.nombre}>
                    <div className="flex items-center justify-between gap-3 text-xs mb-1">
                      <span className="font-semibold text-ink truncate">
                        {idx + 1}. {item.nombre}
                      </span>
                      <span className="font-bold text-lumica-600 shrink-0">
                        {formatCLP(totalSrv)}{" "}
                        <span className="text-ink-subtle font-normal">({item.count})</span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-lumica-50 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-lumica-400 to-lumica-600 transition-all duration-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Sección dedicada de Cancelados y No asistió */}
      <div className="rounded-2xl bg-white border border-rose-200/80 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-rose-500">
              REGISTRO DE CANCELADOS · {periodLabel.toUpperCase()}
            </p>
            <h3 className="mt-1 font-serif text-xl font-bold text-ink">
              Citas canceladas y no asistió ({stats.canceledList.length})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-bold px-3 py-1">
              Tasa: {stats.tasaCancelados}%
            </span>
            <span className="rounded-full bg-gray-100 text-ink font-bold px-3 py-1">
              No concretado: {formatCLP(stats.montoCancelado)}
            </span>
          </div>
        </div>

        {stats.canceledList.length === 0 ? (
          <p className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 px-4 py-3 text-xs font-semibold text-emerald-800">
            ¡Excelente! No hay citas canceladas ni inasistencias registradas en {periodLabel}.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {stats.canceledList.map((c) => {
              const srv = catalog.find((s) => s.id === c.servicio_id);
              return (
                <div
                  key={c.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-ink">{c.cliente_nombre}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          c.estado === "no_show"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {c.estado === "no_show" ? "No asistió" : "Cancelada"}
                      </span>
                    </div>
                    <p className="text-ink-muted mt-0.5">
                      {formatChileanDate(c.fecha_local)} · {c.hora_inicio_local} hrs ·{" "}
                      {srv?.nombre ?? "Servicio"}
                    </p>
                    {c.motivo_cancelacion && (
                      <p className="text-[11px] text-rose-600 mt-0.5">
                        Motivo: {c.motivo_cancelacion}
                      </p>
                    )}
                  </div>
                  <span className="font-bold text-rose-600 shrink-0">
                    {formatCLP(c.precio_cobrado)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tabla Resumen Mensual (listo para imprimir o bajar a Excel) */}
      <div className="rounded-2xl bg-white border border-gray-200/80 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
              EVOLUCIÓN MENSUAL {selectedYear}
            </p>
            <h3 className="mt-1 font-serif text-xl font-bold text-ink">
              Resumen de ventas por mes
            </h3>
          </div>
          <button
            type="button"
            onClick={handleExportAnualExcel}
            className="text-xs font-semibold text-emerald-700 hover:underline self-start sm:self-auto print:hidden"
          >
            Descargar esta tabla en Excel (.csv) →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-gray-50 text-[11px] uppercase tracking-wider text-ink-subtle border-b border-gray-100">
              <tr>
                <th className="py-2.5 px-3">Mes</th>
                <th className="py-2.5 px-3 text-center">Citas</th>
                <th className="py-2.5 px-3 text-center">Completadas</th>
                <th className="py-2.5 px-3 text-center">Cancel. / No-show</th>
                <th className="py-2.5 px-3 text-right">Ventas Reales</th>
                <th className="py-2.5 px-3 text-right">Proyectado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stats.monthlySummary.map((m) => (
                <tr key={m.mesKey} className="hover:bg-lumica-50/30">
                  <td className="py-3 px-3 font-semibold text-ink">{m.label}</td>
                  <td className="py-3 px-3 text-center text-ink-muted">{m.total}</td>
                  <td className="py-3 px-3 text-center font-semibold text-emerald-700">
                    {m.completadas}
                  </td>
                  <td className="py-3 px-3 text-center text-rose-600">{m.canceladas}</td>
                  <td className="py-3 px-3 text-right font-bold text-emerald-700">
                    {formatCLP(m.real)}
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-lumica-600">
                    {formatCLP(m.proj)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mapa de Calor de Horas Peak */}
      <div className="rounded-2xl bg-white border border-gray-200/80 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
              MAPA DE CALOR · {periodLabel.toUpperCase()}
            </p>
            <h3 className="mt-1 font-serif text-xl font-bold text-ink">
              Horas peak por día y bloque horario
            </h3>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-ink-muted">
            <span>Baja</span>
            <span className="w-4 h-4 rounded bg-lumica-50 border border-lumica-100" />
            <span className="w-4 h-4 rounded bg-lumica-200" />
            <span className="w-4 h-4 rounded bg-lumica-400" />
            <span className="w-4 h-4 rounded bg-lumica-600" />
            <span>Alta</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-separate border-spacing-1.5">
            <thead>
              <tr>
                <th className="text-left font-semibold text-ink-subtle pb-2 pr-3">Bloque</th>
                {stats.dias.map((d) => (
                  <th key={d.idx} className="text-center font-semibold text-ink pb-2">
                    {d.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.bloques.map((b) => (
                <tr key={b.key}>
                  <td className="font-medium text-ink-muted pr-3 whitespace-nowrap">
                    {b.label}
                  </td>
                  {stats.dias.map((d) => {
                    const count = stats.heatmap[`${d.idx}-${b.key}`] ?? 0;
                    const ratio = count / stats.maxHeat;
                    const cellClass =
                      count === 0
                        ? "bg-gray-50 text-gray-400"
                        : ratio <= 0.34
                        ? "bg-lumica-100 text-lumica-800"
                        : ratio <= 0.67
                        ? "bg-lumica-300 text-lumica-900"
                        : "bg-lumica-500 text-white";
                    return (
                      <td
                        key={d.idx}
                        className={`rounded-xl py-3 text-center font-bold transition-colors ${cellClass}`}
                      >
                        {count}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
