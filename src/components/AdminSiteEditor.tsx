"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Camera,
  ChevronDown,
  ExternalLink,
  HelpCircle,
  Image as ImageIcon,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  DemoStoreState,
  addFaqItem,
  addGaleriaItem,
  deleteFaqItem,
  deleteGaleriaItem,
  updateGaleriaItem,
  updateSiteContent,
} from "@/lib/demo-store";
import { compressImageFileToDataUrl } from "@/lib/image-utils";
import { ConfirmDialogState } from "./ConfirmActionModal";

interface AdminSiteEditorProps {
  store: DemoStoreState;
  onUpdate: (next: DemoStoreState) => void;
  onToast: (msg: string) => void;
  onGoToTeam: () => void;
  onRequestConfirm: (dialog: ConfirmDialogState) => void;
}

type EditorAccordion = "hero" | "galeria" | "ubicacion" | "faqs";

export function AdminSiteEditor({
  store,
  onUpdate,
  onToast,
  onGoToTeam,
  onRequestConfirm,
}: AdminSiteEditorProps) {
  const sc = store.siteContent;
  const [openPanel, setOpenPanel] = useState<EditorAccordion | null>("hero");

  // Nueva foto de galería
  const [newGalTitulo, setNewGalTitulo] = useState("");
  const [newGalCat, setNewGalCat] = useState("Pestañas");
  const [newGalDesc, setNewGalDesc] = useState("");
  const [newGalSrvId, setNewGalSrvId] = useState(store.servicios[0]?.id ?? "");
  const [newGalImg, setNewGalImg] = useState("/images/gallery-lashes.jpg");

  // Nueva pregunta frecuente
  const [newPregunta, setNewPregunta] = useState("");
  const [newRespuesta, setNewRespuesta] = useState("");

  function togglePanel(id: EditorAccordion) {
    setOpenPanel((prev) => (prev === id ? null : id));
  }

  async function handleUploadImage(
    file: File | undefined,
    onDone: (dataUrl: string) => void
  ) {
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720, 0.82);
      onDone(dataUrl);
      onToast("Imagen cargada y actualizada en la portada.");
    } catch {
      onToast("No se pudo procesar la imagen. Prueba con JPG o PNG.");
    }
  }

  function handleAddGallery(e: React.FormEvent) {
    e.preventDefault();
    if (!newGalTitulo.trim()) return;
    const next = addGaleriaItem({
      titulo: newGalTitulo.trim(),
      categoria: newGalCat,
      descripcion: newGalDesc.trim() || "Resultado real de nuestro estudio Lumica Beauty.",
      imagenUrl: newGalImg,
      servicioId: newGalSrvId || undefined,
    });
    onUpdate(next);
    setNewGalTitulo("");
    setNewGalDesc("");
    onToast("Nueva foto agregada a la galería de la portada.");
  }

  function handleAddFaq(e: React.FormEvent) {
    e.preventDefault();
    if (!newPregunta.trim() || !newRespuesta.trim()) return;
    const next = addFaqItem(newPregunta, newRespuesta);
    onUpdate(next);
    setNewPregunta("");
    setNewRespuesta("");
    onToast("Pregunta frecuente agregada a la portada.");
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
            EDITOR VISUAL DE LA PÁGINA INICIAL
          </p>
          <h2 className="mt-1 font-serif text-xl font-bold text-ink">
            Toca una sección para editar la portada
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Todos los cambios se ven al instante en la página principal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onGoToTeam}
            className="rounded-xl bg-lumica-50 hover:bg-lumica-100 border border-lumica-200 text-lumica-700 text-xs font-bold px-3.5 py-2.5"
          >
            Editar fotos de Equipo →
          </button>
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-4 py-2.5 shadow-pink"
          >
            Ver portada <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 1. ACORDEÓN: PORTADA PRINCIPAL (HERO) */}
      <div className="rounded-2xl bg-white border border-gray-200/80 shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => togglePanel("hero")}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-lumica-50/40 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-lumica-50 text-lumica-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <p className="font-bold text-sm text-ink">Portada principal (Título y bienvenida)</p>
              <p className="text-[11px] text-ink-muted">Edita el nombre, ciudad y texto principal</p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-lumica-500 transition-transform ${
              openPanel === "hero" ? "rotate-180" : ""
            }`}
          />
        </button>

        {openPanel === "hero" && (
          <div className="px-5 pb-5 pt-2 border-t border-gray-100 space-y-3.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-ink mb-1">Etiqueta superior</label>
                <input
                  type="text"
                  value={sc.heroEyebrow}
                  onChange={(e) => onUpdate(updateSiteContent({ heroEyebrow: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                />
              </div>
              <div>
                <label className="block font-semibold text-ink mb-1">Título principal</label>
                <input
                  type="text"
                  value={sc.heroTitulo}
                  onChange={(e) => onUpdate(updateSiteContent({ heroTitulo: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-lumica-400"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-ink mb-1">Descripción de bienvenida</label>
              <textarea
                rows={3}
                value={sc.heroDescripcion}
                onChange={(e) => onUpdate(updateSiteContent({ heroDescripcion: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400 resize-none"
              />
            </div>

            {/* Foto principal del salón */}
            <div className="rounded-2xl bg-lumica-50/60 border border-lumica-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-24 h-16 rounded-xl overflow-hidden bg-white border border-lumica-200 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sc.heroImagenUrl || "/images/hero-salon.jpg"}
                  alt="Foto principal del salón"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="font-bold text-ink text-xs">Foto principal del salón (Portada)</p>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-3.5 py-2 cursor-pointer shadow-xs">
                    <Camera className="w-3.5 h-3.5" />
                    Cambiar foto del salón
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImage(e.target.files?.[0], (url) =>
                          onUpdate(updateSiteContent({ heroImagenUrl: url }))
                        )
                      }
                    />
                  </label>
                  {sc.heroImagenUrl && sc.heroImagenUrl !== "/images/hero-salon.jpg" && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdate(updateSiteContent({ heroImagenUrl: "/images/hero-salon.jpg" }))
                      }
                      className="text-[11px] font-semibold text-lumica-600 underline"
                    >
                      Usar foto original
                    </button>
                  )}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-emerald-600 font-semibold">
              ✓ Guardado automático al escribir.
            </p>
          </div>
        )}
      </div>

      {/* 2. ACORDEÓN: GALERÍA DE SERVICIOS CON IMÁGENES */}
      <div className="rounded-2xl bg-white border border-gray-200/80 shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => togglePanel("galeria")}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-lumica-50/40 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-lumica-50 text-lumica-600 flex items-center justify-center shrink-0">
              <ImageIcon className="w-4 h-4" />
            </span>
            <div>
              <p className="font-bold text-sm text-ink">
                Galería de servicios con imágenes ({sc.galeria.length})
              </p>
              <p className="text-[11px] text-ink-muted">
                Sube fotos de tus trabajos y muéstralas en la portada
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-lumica-500 transition-transform ${
              openPanel === "galeria" ? "rotate-180" : ""
            }`}
          />
        </button>

        {openPanel === "galeria" && (
          <div className="px-5 pb-5 pt-3 border-t border-gray-100 space-y-5">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={sc.mostrarGaleria}
                onChange={(e) => {
                  onUpdate(updateSiteContent({ mostrarGaleria: e.target.checked }));
                  onToast(
                    e.target.checked
                      ? "Galería visible en la portada."
                      : "Galería ocultada de la portada."
                  );
                }}
              />
              Mostrar galería de imágenes en la portada
            </label>

            {/* Tarjetas actuales de la galería */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {sc.galeria.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-gray-200 overflow-hidden bg-gray-50/60"
                >
                  <div className="relative h-36 bg-lumica-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imagenUrl}
                      alt={item.titulo}
                      className="w-full h-full object-cover"
                    />
                    <label className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-ink/80 hover:bg-lumica-600 text-white text-[11px] font-semibold px-3 py-1.5 cursor-pointer transition-colors">
                      <Camera className="w-3.5 h-3.5" /> Cambiar foto
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleUploadImage(e.target.files?.[0], (url) =>
                            onUpdate(updateGaleriaItem(item.id, { imagenUrl: url }))
                          )
                        }
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        onRequestConfirm({
                          title: "¿Eliminar foto de la galería?",
                          message: `¿Estás seguro de que quieres eliminar "${item.titulo}" de la portada? Confirma, ¿sí o no?`,
                          variant: "danger",
                          confirmLabel: "Sí, eliminar",
                          onConfirm: () => {
                            onUpdate(deleteGaleriaItem(item.id));
                            onToast("Foto eliminada de la galería.");
                          },
                        })
                      }
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/95 hover:bg-rose-50 text-rose-600 flex items-center justify-center shadow-sm"
                      aria-label="Eliminar foto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-3 space-y-2 text-xs">
                    <input
                      type="text"
                      value={item.titulo}
                      onChange={(e) =>
                        onUpdate(updateGaleriaItem(item.id, { titulo: e.target.value }))
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-bold text-ink"
                    />
                    <input
                      type="text"
                      value={item.descripcion}
                      onChange={(e) =>
                        onUpdate(updateGaleriaItem(item.id, { descripcion: e.target.value }))
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-ink-muted"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Agregar nueva tarjeta con imagen */}
            <form
              onSubmit={handleAddGallery}
              className="rounded-2xl bg-lumica-50/70 border border-lumica-200 p-4 space-y-3 text-xs"
            >
              <p className="font-bold text-lumica-700 flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> Agregar nueva foto de servicio
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newGalTitulo}
                  onChange={(e) => setNewGalTitulo(e.target.value)}
                  placeholder="Título (ej: Lifting Coreano Natural)"
                  className="rounded-xl border border-lumica-200 bg-white px-3 py-2 text-sm outline-none"
                />
                <input
                  type="text"
                  value={newGalCat}
                  onChange={(e) => setNewGalCat(e.target.value)}
                  placeholder="Etiqueta (Pestañas / Cejas / Manicure)"
                  className="rounded-xl border border-lumica-200 bg-white px-3 py-2 text-sm outline-none"
                />
                <input
                  type="text"
                  value={newGalDesc}
                  onChange={(e) => setNewGalDesc(e.target.value)}
                  placeholder="Descripción breve del resultado..."
                  className="sm:col-span-2 rounded-xl border border-lumica-200 bg-white px-3 py-2 text-sm outline-none"
                />
                <select
                  value={newGalSrvId}
                  onChange={(e) => setNewGalSrvId(e.target.value)}
                  className="rounded-xl border border-lumica-200 bg-white px-3 py-2 text-xs outline-none"
                >
                  {store.servicios.map((s) => (
                    <option key={s.id} value={s.id}>
                      Vincular a: {s.nombre}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-lumica-400 bg-white hover:bg-lumica-50 px-3 py-2 font-semibold text-lumica-700 cursor-pointer">
                  <Camera className="w-4 h-4" /> Subir imagen desde celular/PC
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadImage(e.target.files?.[0], (url) => setNewGalImg(url))
                    }
                  />
                </label>
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold px-5 py-2.5 shadow-pink"
              >
                Agregar a la portada
              </button>
            </form>
          </div>
        )}
      </div>

      {/* 3. ACORDEÓN: DÓNDE ESTAMOS / UBICACIÓN Y CONTACTO */}
      <div className="rounded-2xl bg-white border border-gray-200/80 shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => togglePanel("ubicacion")}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-lumica-50/40 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-lumica-50 text-lumica-600 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </span>
            <div>
              <p className="font-bold text-sm text-ink">
                Dónde estamos, horario y mapa Google Maps
              </p>
              <p className="text-[11px] text-ink-muted">
                Dirección, teléfono, correo, Instagram y pin del mapa
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-lumica-500 transition-transform ${
              openPanel === "ubicacion" ? "rotate-180" : ""
            }`}
          />
        </button>

        {openPanel === "ubicacion" && (
          <div className="px-5 pb-5 pt-3 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label className="block font-semibold text-ink mb-1">Ciudad</label>
              <input
                type="text"
                value={sc.ciudad}
                onChange={(e) => onUpdate(updateSiteContent({ ciudad: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink mb-1">Dirección visible</label>
              <input
                type="text"
                value={sc.direccion}
                onChange={(e) =>
                  onUpdate(
                    updateSiteContent({ direccion: e.target.value, mapaQuery: e.target.value })
                  )
                }
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink mb-1">Horario visible</label>
              <input
                type="text"
                value={sc.horario}
                onChange={(e) => onUpdate(updateSiteContent({ horario: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink mb-1">Teléfono / WhatsApp</label>
              <input
                type="text"
                value={sc.telefonoDisplay}
                onChange={(e) =>
                  onUpdate(
                    updateSiteContent({
                      telefonoDisplay: e.target.value,
                      telefonoWhatsapp: e.target.value.replace(/[^0-9]/g, ""),
                    })
                  )
                }
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink mb-1">Correo de contacto</label>
              <input
                type="email"
                value={sc.correo}
                onChange={(e) => onUpdate(updateSiteContent({ correo: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink mb-1">Enlace de Instagram</label>
              <input
                type="url"
                value={sc.instagramUrl}
                onChange={(e) => onUpdate(updateSiteContent({ instagramUrl: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
              />
            </div>
          </div>
        )}
      </div>

      {/* 4. ACORDEÓN: PREGUNTAS FRECUENTES EN PORTADA */}
      <div className="rounded-2xl bg-white border border-gray-200/80 shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => togglePanel("faqs")}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-lumica-50/40 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-lumica-50 text-lumica-600 flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </span>
            <div>
              <p className="font-bold text-sm text-ink">
                Preguntas frecuentes en portada ({sc.faqs.length})
              </p>
              <p className="text-[11px] text-ink-muted">
                Agrega o elimina dudas frecuentes visibles en el inicio
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-lumica-500 transition-transform ${
              openPanel === "faqs" ? "rotate-180" : ""
            }`}
          />
        </button>

        {openPanel === "faqs" && (
          <div className="px-5 pb-5 pt-3 border-t border-gray-100 space-y-4">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={sc.mostrarFaqs}
                onChange={(e) =>
                  onUpdate(updateSiteContent({ mostrarFaqs: e.target.checked }))
                }
              />
              Mostrar bloque de Preguntas Frecuentes en la portada
            </label>

            <div className="space-y-2">
              {sc.faqs.map((faq) => (
                <div
                  key={faq.id}
                  className="rounded-xl bg-gray-50 border border-gray-100 p-3.5 flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-ink">{faq.pregunta}</p>
                    <p className="text-ink-muted mt-1">{faq.respuesta}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestConfirm({
                        title: "¿Eliminar pregunta frecuente?",
                        message: `¿Estás seguro de que quieres eliminar "${faq.pregunta}"? Confirma, ¿sí o no?`,
                        variant: "danger",
                        confirmLabel: "Sí, eliminar",
                        onConfirm: () => {
                          onUpdate(deleteFaqItem(faq.id));
                          onToast("Pregunta eliminada.");
                        },
                      })
                    }
                    className="text-rose-500 hover:text-rose-700 p-1 shrink-0"
                    aria-label="Eliminar pregunta"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddFaq}
              className="rounded-2xl bg-lumica-50/70 border border-lumica-200 p-4 space-y-2.5 text-xs"
            >
              <p className="font-bold text-lumica-700">Agregar nueva pregunta</p>
              <input
                type="text"
                required
                value={newPregunta}
                onChange={(e) => setNewPregunta(e.target.value)}
                placeholder="Ej: ¿Puedo ir con acompañante?"
                className="w-full rounded-xl border border-lumica-200 bg-white px-3 py-2 text-sm outline-none"
              />
              <textarea
                rows={2}
                required
                value={newRespuesta}
                onChange={(e) => setNewRespuesta(e.target.value)}
                placeholder="Escribe la respuesta clara para tus clientas..."
                className="w-full rounded-xl border border-lumica-200 bg-white px-3 py-2 text-sm outline-none resize-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold px-4 py-2 shadow-pink"
              >
                Agregar pregunta
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
