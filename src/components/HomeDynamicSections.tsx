"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ChevronDown,
  ExternalLink,
  MapPin,
  MessageCircle,
  Navigation,
  Sparkles,
} from "lucide-react";
import { FAQS_LUMICA, NEGOCIO_LUMICA, SERVICIOS_LUMICA } from "@/lib/data";
import { SiteContent, createInitialSeedState, loadDemoState } from "@/lib/demo-store";

function useSiteContent(): SiteContent {
  const [content, setContent] = useState<SiteContent>(() => createInitialSeedState().siteContent);

  useEffect(() => {
    const sync = () => setContent(loadDemoState().siteContent);
    sync();
    window.addEventListener("lumica-store-updated", sync);
    return () => window.removeEventListener("lumica-store-updated", sync);
  }, []);

  return content;
}

export function HomeHeroTextClient() {
  const content = useSiteContent();
  const [srvCount, setSrvCount] = useState(SERVICIOS_LUMICA.length);

  useEffect(() => {
    const sync = () =>
      setSrvCount(loadDemoState().servicios.filter((s) => s.activo).length);
    sync();
    window.addEventListener("lumica-store-updated", sync);
    return () => window.removeEventListener("lumica-store-updated", sync);
  }, []);

  return (
    <div className="order-2 lg:order-1 lg:col-span-6 flex flex-col">
      {/* Información relevante (título y nombre) visible debajo de las fotos en celular y arriba en PC */}
      <div className="order-1 lg:order-1">
        <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-lumica-500">
          {content.heroEyebrow}
        </p>

        <h1 className="mt-1.5 lg:mt-2.5 font-serif text-3xl sm:text-5xl lg:text-[56px] font-bold tracking-tight text-ink leading-[1.06]">
          {content.heroTitulo}
        </h1>
      </div>

      {/* Botón principal de reserva inmediatamente accesible */}
      <div className="order-2 lg:order-3 mt-4 lg:mt-6 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
        <Link
          href="/reservar"
          prefetch={true}
          className="inline-flex items-center justify-center rounded-xl bg-lumica-500 hover:bg-lumica-600 active:scale-[0.99] text-white font-semibold text-sm px-6 py-3.5 shadow-pink transition-all"
        >
          Reservar mi hora
        </Link>
        <Link
          href="#servicios"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-lumica-50 border border-gray-200 hover:border-lumica-300 text-ink font-semibold text-sm px-6 py-3.5 transition-all"
        >
          Ver servicios y precios
          <ArrowDown className="w-4 h-4 text-lumica-500" />
        </Link>
      </div>

      <p className="order-3 lg:order-2 mt-4 lg:mt-5 text-sm sm:text-base leading-relaxed text-ink-muted max-w-xl">
        {content.heroDescripcion}
      </p>

      <div className="order-4 lg:order-4 mt-6 pt-4 border-t border-lumica-100/80 grid grid-cols-3 gap-3 sm:gap-4 max-w-lg">
        <div>
          <p className="font-serif font-bold text-sm sm:text-lg text-ink">24/7</p>
          <p className="text-[11px] sm:text-xs text-ink-muted mt-0.5">reserva online</p>
        </div>
        <div>
          <p className="font-serif font-bold text-sm sm:text-lg text-ink">Desde $10.000</p>
          <p className="text-[11px] sm:text-xs text-ink-muted mt-0.5">{srvCount} servicios</p>
        </div>
        <div>
          <p className="font-serif font-bold text-sm sm:text-lg text-ink">Horario</p>
          <p className="text-[11px] sm:text-xs text-ink-muted mt-0.5 leading-snug">
            {content.horario}
          </p>
        </div>
      </div>
    </div>
  );
}

export function HomeHeroSalonVisual() {
  const content = useSiteContent();
  const mainPhoto = content.heroImagenUrl || "/images/hero-salon.jpg";

  const miniCards = [
    { label: "Pestañas", img: "/images/gallery-lashes.jpg" },
    { label: "Cejas", img: "/images/service-brows.jpg" },
    { label: "Uñas", img: "/images/gallery-nails.jpg" },
  ];

  return (
    <div className="order-1 lg:order-2 lg:col-span-6 space-y-2.5 sm:space-y-3">
      {/* Fotografía limpia del Salón de Belleza (sin texto encima para máxima visibilidad) */}
      <div className="relative rounded-3xl overflow-hidden border-2 sm:border-4 border-white shadow-xl shadow-lumica-500/12 bg-lumica-50 aspect-[4/3] min-h-[250px] sm:min-h-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mainPhoto}
          alt={`Salón de belleza ${content.heroTitulo} en ${content.ciudad}`}
          className="w-full h-full object-cover"
        />
      </div>

      {/* 3 postales reales de lo que se hace en el salón */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {miniCards.map((item) => (
          <Link
            key={item.label}
            href="#servicios"
            className="group relative rounded-2xl overflow-hidden border-2 border-white shadow-card aspect-[4/3] bg-lumica-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.img}
              alt={item.label}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
            <span className="absolute bottom-2 left-2.5 text-xs sm:text-sm font-bold text-white drop-shadow-xs">
              {item.label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function HomeGallerySection() {
  const content = useSiteContent();

  if (!content.mostrarGaleria || content.galeria.length === 0) return null;

  return (
    <section id="galeria" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] uppercase text-lumica-500">
            <Sparkles className="w-3.5 h-3.5" /> RESULTADOS REALES
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-ink">
            Nuestros servicios en imágenes
          </h2>
          <p className="mt-2 text-sm text-ink-muted max-w-xl">
            Conoce el acabado delicado y natural de nuestros tratamientos más solicitados.
          </p>
        </div>
        <Link
          href="/reservar"
          className="inline-flex items-center justify-center rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs sm:text-sm font-semibold px-5 py-2.5 shadow-pink self-start sm:self-auto"
        >
          Reservar mi hora
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {content.galeria.map((item) => (
          <article
            key={item.id}
            className="group rounded-3xl bg-white border border-gray-200/80 hover:border-lumica-300 overflow-hidden shadow-card flex flex-col transition-all"
          >
            <div className="relative aspect-[4/3] w-full bg-lumica-50 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imagenUrl}
                alt={item.titulo}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <span className="absolute top-3 left-3 rounded-full bg-white/95 backdrop-blur-xs text-lumica-600 text-[11px] font-bold px-3 py-1 shadow-sm">
                {item.categoria}
              </span>
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold text-ink">{item.titulo}</h3>
                <p className="mt-1.5 text-xs sm:text-sm text-ink-muted leading-relaxed">
                  {item.descripcion}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                <span className="text-[11px] font-medium text-ink-subtle">
                  {NEGOCIO_LUMICA.nombre} · {content.ciudad}
                </span>
                <Link
                  href={item.servicioId ? `/reservar?servicio=${item.servicioId}` : "/reservar"}
                  className="text-xs font-bold text-lumica-600 hover:text-lumica-700"
                >
                  Reservar →
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function HomeFaqSection() {
  const content = useSiteContent();
  const [openId, setOpenId] = useState<string | null>(content.faqs[0]?.id ?? null);

  if (!content.mostrarFaqs) return null;

  const list =
    content.faqs.length > 0
      ? content.faqs
      : FAQS_LUMICA.map((f, i) => ({ id: `f-${i}`, ...f }));

  return (
    <section id="preguntas" className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
      <div className="text-center max-w-xl mx-auto mb-8">
        <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-lumica-500">
          DUDAS COMUNES
        </p>
        <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-ink">
          Preguntas frecuentes
        </h2>
        <p className="mt-2 text-sm text-ink-muted">
          Todo lo que necesitas saber antes de venir a tu sesión.
        </p>
      </div>

      <div className="space-y-3">
        {list.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div
              key={faq.id}
              className={`rounded-2xl bg-white border transition-all ${
                isOpen ? "border-lumica-300 shadow-soft" : "border-gray-200/80"
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-4"
              >
                <span className="font-semibold text-sm sm:text-base text-ink">
                  {faq.pregunta}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-lumica-500 shrink-0 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 text-xs sm:text-sm leading-relaxed text-ink-muted border-t border-gray-100 pt-3">
                  {faq.respuesta}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function HomeLocationSection() {
  const content = useSiteContent();
  const mapQueryEncoded = encodeURIComponent(content.mapaQuery || content.direccion);
  const waClean = content.telefonoWhatsapp.replace(/[^0-9]/g, "");

  return (
    <section id="ubicacion" className="bg-white border-t border-gray-100 py-14 sm:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 rounded-3xl bg-white border border-gray-200/80 p-6 sm:p-8 flex flex-col justify-between shadow-card">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-lumica-500">
                ENCUÉNTRANOS
              </p>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-ink">
                {content.heroTitulo} en {content.ciudad}
              </h2>

              <dl className="mt-6 divide-y divide-gray-100 text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-ink-subtle">Dirección</dt>
                  <dd className="font-semibold text-ink text-right">{content.direccion}</dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-ink-subtle">Horario</dt>
                  <dd className="font-semibold text-ink text-right">{content.horario}</dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-ink-subtle">Teléfono</dt>
                  <dd className="font-semibold text-ink text-right">{content.telefonoDisplay}</dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-ink-subtle">Correo</dt>
                  <dd className="font-semibold text-ink text-right break-all">
                    {content.correo}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                href="/reservar"
                className="inline-flex items-center justify-center rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 shadow-pink transition-all"
              >
                Reservar mi hora
              </Link>
              <a
                href={`https://wa.me/${waClean}?text=${encodeURIComponent(
                  "¡Hola Lumica Beauty! Quiero consultar por una hora."
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 hover:border-lumica-300 text-ink text-xs sm:text-sm font-medium px-4 py-2.5 transition-all"
              >
                <MessageCircle className="w-4 h-4 text-emerald-500" />
                WhatsApp
              </a>
              <a
                href={content.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 hover:border-lumica-300 text-ink text-xs sm:text-sm font-medium px-4 py-2.5 transition-all"
              >
                Instagram
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-gray-200/80 shadow-card bg-white flex flex-col">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-2 bg-lumica-50/50">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-full bg-lumica-500 text-white flex items-center justify-center shrink-0">
                  <MapPin className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink truncate">{content.direccion}</p>
                  <p className="text-[11px] text-ink-muted truncate">
                    Google Maps · {content.ciudad}, Chile
                  </p>
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${mapQueryEncoded}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-semibold px-3.5 py-2 shadow-pink shrink-0 transition-all"
              >
                <Navigation className="w-3.5 h-3.5" />
                Cómo llegar
              </a>
            </div>

            <div className="relative w-full h-[320px] sm:h-[360px] lg:flex-1 lg:min-h-[340px] bg-gray-100">
              <iframe
                title={`Ubicación ${content.heroTitulo} en Google Maps`}
                src={`https://maps.google.com/maps?q=${mapQueryEncoded}&t=&z=16&ie=UTF8&iwloc=&output=embed`}
                className="absolute inset-0 w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>

            <div className="px-4 py-2.5 bg-white border-t border-gray-100 flex items-center justify-between text-xs">
              <span className="text-ink-subtle">Atención con hora agendada</span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapQueryEncoded}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-lumica-600 hover:underline"
              >
                Abrir en Google Maps <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
