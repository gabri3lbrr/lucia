"use client";

import { useState } from "react";
import { Award, Check, Edit3, Gift, Plus, Sparkles, Trash2, X } from "lucide-react";
import { formatCLP } from "@/lib/data";
import {
  DemoStoreState,
  PremioPuntos,
  addPremioPuntos,
  deletePremioPuntos,
  recalcularPuntosPorPrecio,
  setPuntosParaServicio,
  updatePremioPuntos,
  updatePuntosConfig,
} from "@/lib/demo-store";
import { ConfirmDialogState } from "./ConfirmActionModal";

interface AdminPointsManagerProps {
  store: DemoStoreState;
  onUpdate: (next: DemoStoreState) => void;
  onToast: (msg: string) => void;
  onRequestConfirm: (dialog: ConfirmDialogState) => void;
}

export function AdminPointsManager({
  store,
  onUpdate,
  onToast,
  onRequestConfirm,
}: AdminPointsManagerProps) {
  const cfg = store.puntosConfig;
  const [ptsPorMil, setPtsPorMil] = useState(String(cfg.puntosPorCadaMil));

  // Draft values for per-service points inputs
  const [draftPts, setDraftPts] = useState<Record<string, string>>({});

  // Form crear / editar premio
  const [showRewardForm, setShowRewardForm] = useState(false);
  const [editingRewardId, setEditingRewardId] = useState<string | null>(null);
  const [rwTitulo, setRwTitulo] = useState("");
  const [rwDescuento, setRwDescuento] = useState("5000");
  const [rwCosto, setRwCosto] = useState("200");
  const [rwBadge, setRwBadge] = useState("Nuevo");

  function openCreateReward() {
    setEditingRewardId(null);
    setRwTitulo("");
    setRwDescuento("5000");
    setRwCosto("200");
    setRwBadge("Nuevo");
    setShowRewardForm(true);
  }

  function openEditReward(r: PremioPuntos) {
    setEditingRewardId(r.id);
    setRwTitulo(r.titulo);
    setRwDescuento(String(r.descuentoClp));
    setRwCosto(String(r.costoPuntos));
    setRwBadge(r.badge);
    setShowRewardForm(true);
  }

  function handleSaveReward(e: React.FormEvent) {
    e.preventDefault();
    if (!rwTitulo.trim()) return;
    const dcto = Number(rwDescuento) || 1000;
    const costo = Number(rwCosto) || 100;

    if (editingRewardId) {
      const targetId = editingRewardId;
      const cleanTitle = rwTitulo.trim();
      onRequestConfirm({
        title: "¿Editar premio de puntos?",
        message: `¿Estás seguro de que quieres editar "${cleanTitle}" (${costo} pts · ${formatCLP(
          dcto
        )} dcto.)? Confirma, ¿sí o no?`,
        variant: "edit",
        confirmLabel: "Sí, guardar premio",
        onConfirm: () => {
          onUpdate(
            updatePremioPuntos(targetId, {
              titulo: cleanTitle,
              descuentoClp: dcto,
              costoPuntos: costo,
              badge: rwBadge.trim() || "Premio",
            })
          );
          onToast(`Premio "${cleanTitle}" actualizado en Mi Cuenta.`);
          setShowRewardForm(false);
          setEditingRewardId(null);
        },
      });
    } else {
      onUpdate(
        addPremioPuntos({
          titulo: rwTitulo,
          descuentoClp: dcto,
          costoPuntos: costo,
          badge: rwBadge,
        })
      );
      onToast(`Premio "${rwTitulo.trim()}" creado. Ya es canjeable en /mi-cuenta.`);
      setShowRewardForm(false);
      setEditingRewardId(null);
    }
  }

  function handleApplyFormula(e: React.FormEvent) {
    e.preventDefault();
    const rate = Number(ptsPorMil);
    if (isNaN(rate) || rate < 0) return;
    onRequestConfirm({
      title: "¿Recalcular puntos de todos los servicios?",
      message: `¿Estás seguro de que quieres asignar ${rate} puntos por cada $1.000 a todos los servicios? Confirma, ¿sí o no?`,
      variant: "edit",
      confirmLabel: "Sí, aplicar regla",
      onConfirm: () => {
        onUpdate(recalcularPuntosPorPrecio(rate));
        onToast(`Puntos recalculados (${rate} pts cada $1.000).`);
      },
    });
  }

  function handleSaveServicePoints(servicioId: string, servicioNombre: string, currentVal: number) {
    const raw = draftPts[servicioId];
    const nextVal = raw !== undefined ? Number(raw) : currentVal;
    if (isNaN(nextVal) || nextVal < 0) return;
    onRequestConfirm({
      title: "¿Cambiar puntos de este servicio?",
      message: `¿Estás seguro de que "${servicioNombre}" otorgue ${nextVal} puntos para la próxima visita? Confirma, ¿sí o no?`,
      variant: "edit",
      confirmLabel: "Sí, guardar puntos",
      onConfirm: () => {
        onUpdate(setPuntosParaServicio(servicioId, nextVal));
        onToast(`"${servicioNombre}" ahora otorga ${nextVal} pts.`);
      },
    });
  }

  return (
    <div className="space-y-6">
      {/* 1. Estado del Programa + Premios Canjeables */}
      <section className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
              CLUB LUMICA · PREMIOS CANJEABLES
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold text-ink">
              Premios que ven las clientas en Mi Cuenta ({store.premiosPuntos.length})
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Crea, edita o elimina los premios y define cuántos puntos cuesta cada uno.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onUpdate(updatePuntosConfig({ activo: !cfg.activo }));
                onToast(
                  cfg.activo
                    ? "Programa de puntos pausado."
                    : "Programa de puntos activado."
                );
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold border ${
                cfg.activo
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-gray-100 border-gray-200 text-gray-600"
              }`}
            >
              {cfg.activo ? "Programa Activo" : "Programa Pausado"}
            </button>
            <button
              type="button"
              onClick={openCreateReward}
              className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-4 py-2.5 shadow-pink"
            >
              <Plus className="w-4 h-4" /> Nuevo premio
            </button>
          </div>
        </div>

        {showRewardForm && (
          <form
            onSubmit={handleSaveReward}
            className="rounded-2xl bg-lumica-50/70 border-2 border-lumica-300 p-4 space-y-3.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <p className="font-bold text-sm text-ink">
                {editingRewardId ? "Editar premio" : "Crear nuevo premio canjeable"}
              </p>
              <button
                type="button"
                onClick={() => setShowRewardForm(false)}
                className="p-1 text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-ink mb-1">Nombre del premio *</label>
                <input
                  type="text"
                  required
                  value={rwTitulo}
                  onChange={(e) => setRwTitulo(e.target.value)}
                  placeholder="Ej: $5.000 de descuento en Esmaltado o Lifting"
                  className="w-full rounded-xl border border-lumica-200 bg-white px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-ink mb-1">Costo en puntos *</label>
                <input
                  type="number"
                  required
                  min={10}
                  step={10}
                  value={rwCosto}
                  onChange={(e) => setRwCosto(e.target.value)}
                  className="w-full rounded-xl border border-lumica-200 bg-white px-3.5 py-2.5 text-sm font-bold text-lumica-600 outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-ink mb-1">Descuento (CLP) *</label>
                <input
                  type="number"
                  required
                  min={500}
                  step={500}
                  value={rwDescuento}
                  onChange={(e) => setRwDescuento(e.target.value)}
                  className="w-full rounded-xl border border-lumica-200 bg-white px-3.5 py-2.5 text-sm font-bold text-ink outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-ink mb-1">Etiqueta</label>
                <input
                  type="text"
                  value={rwBadge}
                  onChange={(e) => setRwBadge(e.target.value)}
                  placeholder="Popular / Favorito / VIP"
                  className="w-full rounded-xl border border-lumica-200 bg-white px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold px-5 py-2.5 shadow-pink"
            >
              {editingRewardId ? "Guardar premio" : "Crear premio"}
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {store.premiosPuntos.map((rw) => (
            <div
              key={rw.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                rw.activo ? "border-lumica-200 bg-white" : "border-gray-200 opacity-55 bg-gray-50"
              }`}
            >
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-lumica-50 text-lumica-600 text-[11px] font-bold px-2.5 py-0.5">
                  <Gift className="w-3 h-3" /> {rw.badge}
                </span>
                <p className="mt-2 font-bold text-sm text-ink leading-snug">{rw.titulo}</p>
                <p className="mt-1.5 font-serif text-xl font-bold text-lumica-500">
                  {rw.costoPuntos} pts
                </p>
                <p className="text-[11px] text-ink-muted">
                  Descuenta {formatCLP(rw.descuentoClp)} al canjear
                </p>
              </div>

              <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdate(updatePremioPuntos(rw.id, { activo: !rw.activo }))
                  }
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                    rw.activo ? "bg-emerald-50 text-emerald-700" : "bg-gray-200 text-gray-600"
                  }`}
                >
                  {rw.activo ? "Activo" : "Oculto"}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditReward(rw)}
                    className="inline-flex items-center gap-1 rounded-lg bg-lumica-50 text-lumica-700 px-2.5 py-1.5 text-xs font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestConfirm({
                        title: "¿Eliminar premio de puntos?",
                        message: `¿Estás seguro de que quieres eliminar "${rw.titulo}"? Confirma, ¿sí o no?`,
                        variant: "danger",
                        confirmLabel: "Sí, eliminar",
                        onConfirm: () => {
                          onUpdate(deletePremioPuntos(rw.id));
                          onToast("Premio eliminado.");
                        },
                      })
                    }
                    className="rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 p-1.5"
                    aria-label="Eliminar premio"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Puntos otorgados por cada servicio/compra (SOLO VISIBLE PARA EL ADMIN) */}
      <section className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
              <Award className="w-3.5 h-3.5" /> SOLO ADMINISTRADOR · PUNTOS POR COMPRA
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold text-ink">
              ¿Cuántos puntos entrega cada servicio?
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Define cuántos puntos acumula la clienta para su próxima cita al reservar cada
              servicio.
            </p>
          </div>

          <form
            onSubmit={handleApplyFormula}
            className="flex flex-wrap items-center gap-2 rounded-xl bg-lumica-50 border border-lumica-200 px-3 py-2 text-xs"
          >
            <Sparkles className="w-4 h-4 text-lumica-500 shrink-0" />
            <span className="font-semibold text-ink">Regla rápida:</span>
            <input
              type="number"
              min={0}
              max={100}
              value={ptsPorMil}
              onChange={(e) => setPtsPorMil(e.target.value)}
              className="w-16 rounded-lg border border-lumica-200 bg-white px-2 py-1 text-center font-bold text-lumica-600"
            />
            <span className="text-ink-muted">pts cada $1.000</span>
            <button
              type="submit"
              className="rounded-lg bg-ink text-white font-bold px-3 py-1.5"
            >
              Aplicar
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {store.servicios.map((s) => {
            const currentPts =
              cfg.puntosPorServicio[s.id] ?? cfg.puntosPorReservaDefault;
            const inputVal = draftPts[s.id] ?? String(currentPts);
            const dirty = Number(inputVal) !== currentPts;

            return (
              <div
                key={s.id}
                className="rounded-xl border border-gray-200/80 px-3.5 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-xs sm:text-sm text-ink truncate">{s.nombre}</p>
                  <p className="text-[11px] text-ink-subtle">
                    Valor: {formatCLP(s.precio)} · {s.duracion_min} min
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min={0}
                    step={10}
                    value={inputVal}
                    onChange={(e) =>
                      setDraftPts((prev) => ({ ...prev, [s.id]: e.target.value }))
                    }
                    className="w-20 rounded-lg border border-lumica-200 px-2 py-1.5 text-center text-xs font-bold text-lumica-600 outline-none focus:border-lumica-500"
                    aria-label={`Puntos para ${s.nombre}`}
                  />
                  <span className="text-[11px] font-semibold text-ink-subtle">pts</span>
                  <button
                    type="button"
                    onClick={() => handleSaveServicePoints(s.id, s.nombre, currentPts)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold inline-flex items-center gap-1 transition-all ${
                      dirty
                        ? "bg-lumica-500 text-white shadow-sm"
                        : "bg-gray-100 text-ink-muted hover:bg-lumica-50 hover:text-lumica-600"
                    }`}
                    title="Guardar puntos de este servicio"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
