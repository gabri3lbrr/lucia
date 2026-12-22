"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Star,
  Clock,
  X,
  CheckCircle2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import {
  SERVICE_CATEGORIES,
  Servicio,
  ServiceCategory,
  defaultImageForCategory,
  formatCLP,
  truncateText,
} from "@/lib/data";
import { loadDemoState } from "@/lib/demo-store";

interface ServicesCatalogProps {
  servicios: Servicio[];
}

const MOBILE_PAGE_SIZE = 4;

const CATEGORY_LABELS: Record<"Todos" | ServiceCategory, string> = {
  Todos: "Todos",
  Pestañas: "Pestañas & Lifting",
  Cejas: "Cejas",
  Uñas: "Uñas & Manicure",
  Combos: "Combos & Promos",
};

export function ServicesCatalog({ servicios }: ServicesCatalogProps) {
  const [liveServicios, setLiveServicios] = useState<Servicio[]>(servicios);
  const [filter, setFilter] = useState<"Todos" | ServiceCategory>("Todos");
  const [mobilePage, setMobilePage] = useState(0);
  const [showAllMobile, setShowAllMobile] = useState(false);
  const [selectedModal, setSelectedModal] = useState<Servicio | null>(null);

  useEffect(() => {
    const sync = () => {
      const s = loadDemoState();
      setLiveServicios(s.servicios.filter((item) => item.activo));
    };
    sync();
    window.addEventListener("lumica-store-updated", sync);
    return () => window.removeEventListener("lumica-store-updated", sync);
  }, []);

  const filtered =
    filter === "Todos"
      ? liveServicios
      : liveServicios.filter((s) => s.categoria === filter);

  const totalMobilePages = Math.max(1, Math.ceil(filtered.length / MOBILE_PAGE_SIZE));
  const safeMobilePage = Math.min(mobilePage, totalMobilePages - 1);
  const mobileSlice = showAllMobile
    ? filtered
    : filtered.slice(
        safeMobilePage * MOBILE_PAGE_SIZE,
        (safeMobilePage + 1) * MOBILE_PAGE_SIZE
      );

  const tabs: Array<"Todos" | ServiceCategory> = ["Todos", ...SERVICE_CATEGORIES];

  function countByTab(tab: "Todos" | ServiceCategory) {
    if (tab === "Todos") return liveServicios.length;
    return liveServicios.filter((s) => s.categoria === tab).length;
  }

  function renderCard(s: Servicio) {
    const imgSrc = s.imagen_url || defaultImageForCategory(s.categoria);

    return (
      <article
        key={s.id}
        className={`group rounded-3xl bg-white overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card ${
          s.recomendado
            ? "border-2 border-lumica-400/90 shadow-soft"
            : "border border-gray-200/80 hover:border-lumica-200"
        }`}
      >
        <div>
          {/* Fotografía visual del servicio */}
          <div className="relative aspect-[16/10] w-full bg-lumica-50 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgSrc}
              alt={s.nombre}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/25 to-transparent pointer-events-none" />
            <span className="absolute top-3 left-3 rounded-full bg-white/95 backdrop-blur-xs text-lumica-700 text-[10px] font-bold px-2.5 py-1 shadow-xs">
              {s.categoria}
            </span>
            {s.recomendado && (
              <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-lumica-500 text-white text-[10px] font-semibold px-2.5 py-1 shadow-sm">
                <Star className="w-2.5 h-2.5 fill-current" />
                Recomendado
              </span>
            )}
          </div>

          <div className="p-5 pb-3">
            <h3 className="font-semibold text-[15px] leading-snug text-ink group-hover:text-lumica-600 transition-colors">
              <button
                type="button"
                onClick={() => setSelectedModal(s)}
                className="text-left hover:text-lumica-600 transition-colors"
              >
                {s.nombre}
              </button>
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-ink-muted line-clamp-2">
              {truncateText(s.descripcionCompleta || s.descripcionCorta, 92)}
            </p>

            <div className="mt-3.5 flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                <Clock className="w-3 h-3 text-lumica-400" />
                {s.duracion_min} min
              </span>
              <button
                type="button"
                onClick={() => setSelectedModal(s)}
                className="text-[11px] font-semibold text-lumica-500 hover:text-lumica-700 hover:underline"
              >
                Leer completo
              </button>
            </div>
          </div>
        </div>

        <div className="mx-5 mb-5 mt-2 pt-3.5 border-t border-gray-100 flex items-center justify-between gap-2">
          <span className="font-serif text-lg font-bold text-lumica-500">
            {formatCLP(s.precio)}
          </span>
          <Link
            href={`/reservar?servicio=${s.id}`}
            prefetch={true}
            className="inline-flex items-center gap-1 rounded-xl bg-lumica-50 hover:bg-lumica-500 hover:text-white px-3.5 py-1.5 text-xs font-semibold text-lumica-600 transition-colors"
          >
            Reservar <span aria-hidden="true">→</span>
          </Link>
        </div>
      </article>
    );
  }

  return (
    <div>
      {/* Filter pills separados por especialidad */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2 flex-wrap">
          {tabs.map((tab) => {
            const active = filter === tab;
            const qty = countByTab(tab);
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setFilter(tab);
                  setMobilePage(0);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 sm:py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? "bg-lumica-500 text-white shadow-sm"
                    : "bg-white text-ink-muted border border-gray-200 hover:border-lumica-300 hover:text-lumica-600"
                }`}
              >
                <span>{CATEGORY_LABELS[tab]}</span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    active ? "bg-white/20 text-white" : "bg-lumica-50 text-lumica-600"
                  }`}
                >
                  {qty}
                </span>
              </button>
            );
          })}
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
          <Sparkles className="w-3.5 h-3.5 text-lumica-400" />
          {filtered.length} {filtered.length === 1 ? "servicio" : "servicios"}
        </span>
      </div>

      {/* MOBILE VIEW (< 640px): tarjetas con foto y navegación izquierda/derecha */}
      <div className="sm:hidden space-y-4">
        {!showAllMobile && totalMobilePages > 1 && (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-white border border-lumica-200/80 px-3 py-2 shadow-xs">
            <button
              type="button"
              disabled={safeMobilePage === 0}
              onClick={() => setMobilePage((p) => Math.max(0, p - 1))}
              aria-label="Servicios anteriores"
              className="w-9 h-9 rounded-full bg-lumica-500 disabled:bg-gray-200 text-white disabled:text-gray-400 flex items-center justify-center shadow-xs transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="text-center">
              <p className="text-xs font-bold text-ink">
                Página {safeMobilePage + 1} de {totalMobilePages}
              </p>
              <button
                type="button"
                onClick={() => setShowAllMobile(true)}
                className="text-[11px] font-semibold text-lumica-600 underline"
              >
                Ver los {filtered.length} seguidos
              </button>
            </div>
            <button
              type="button"
              disabled={safeMobilePage >= totalMobilePages - 1}
              onClick={() => setMobilePage((p) => Math.min(totalMobilePages - 1, p + 1))}
              aria-label="Siguientes servicios"
              className="w-9 h-9 rounded-full bg-lumica-500 disabled:bg-gray-200 text-white disabled:text-gray-400 flex items-center justify-center shadow-xs transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4">{mobileSlice.map(renderCard)}</div>

        {totalMobilePages > 1 && (
          <div className="flex items-center justify-between gap-2 pt-1">
            {showAllMobile ? (
              <button
                type="button"
                onClick={() => {
                  setShowAllMobile(false);
                  setMobilePage(0);
                }}
                className="w-full rounded-xl border border-lumica-200 bg-white py-2.5 text-xs font-semibold text-lumica-600"
              >
                Volver a vista por páginas
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={safeMobilePage === 0}
                  onClick={() => setMobilePage((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 disabled:bg-gray-200 text-white disabled:text-gray-400 px-4 py-2.5 text-xs font-bold shadow-xs"
                >
                  <ChevronLeft className="w-4 h-4" /> Anterior
                </button>
                <span className="text-xs font-semibold text-ink-muted">
                  {safeMobilePage + 1} / {totalMobilePages}
                </span>
                <button
                  type="button"
                  disabled={safeMobilePage >= totalMobilePages - 1}
                  onClick={() => setMobilePage((p) => Math.min(totalMobilePages - 1, p + 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 disabled:bg-gray-200 text-white disabled:text-gray-400 px-4 py-2.5 text-xs font-bold shadow-xs"
                >
                  Siguiente <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* DESKTOP & TABLET VIEW (>= 640px): 2 a 3 columnas editoriales para lucir las fotos */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(renderCard)}
      </div>

      {/* Modal "Leer completo" */}
      {selectedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4"
          onClick={() => setSelectedModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white overflow-hidden shadow-2xl border border-lumica-100 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Banner con la foto del servicio */}
            <div className="relative aspect-[16/9] w-full bg-lumica-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedModal.imagen_url || defaultImageForCategory(selectedModal.categoria)}
                alt={selectedModal.nombre}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedModal(null)}
                className="absolute top-3 right-3 rounded-full bg-white/90 hover:bg-white p-2 text-ink shadow-md"
                aria-label="Cerrar detalle"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="absolute bottom-3 left-4 rounded-full bg-white/95 text-lumica-700 text-xs font-bold px-3 py-1 shadow-sm">
                {selectedModal.categoria}
              </span>
            </div>

            <div className="p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  {selectedModal.recomendado && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-lumica-500 text-white text-[11px] font-semibold px-2.5 py-0.5 mb-2">
                      <Star className="w-3 h-3 fill-current" /> Recomendado
                    </span>
                  )}
                  <h3 className="font-serif text-2xl font-bold text-ink">
                    {selectedModal.nombre}
                  </h3>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-ink-muted whitespace-pre-line">
                {selectedModal.descripcionCompleta || selectedModal.descripcionCorta}
              </p>

              {selectedModal.mostrarIncluye !== false && selectedModal.incluye.length > 0 && (
                <div className="mt-5 rounded-2xl bg-lumica-50/70 border border-lumica-100 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-lumica-600 mb-2">
                    ¿Qué incluye este servicio?
                  </p>
                  <ul className="space-y-1.5">
                    {selectedModal.incluye.map((item, idx) => (
                      <li key={`${item}-${idx}`} className="flex items-center gap-2 text-xs text-ink">
                        <CheckCircle2 className="w-4 h-4 text-lumica-500 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-gray-100">
                <div>
                  <p className="text-xs text-ink-subtle">
                    Valor · {selectedModal.duracion_min} min
                  </p>
                  <p className="font-serif text-2xl font-bold text-lumica-500">
                    {formatCLP(selectedModal.precio)}
                  </p>
                </div>
                <Link
                  href={`/reservar?servicio=${selectedModal.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white px-5 py-2.5 text-xs sm:text-sm font-semibold shadow-pink"
                >
                  Reservar hora <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
