import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ServicesCatalog } from "@/components/ServicesCatalog";
import { TeamSectionClient } from "@/components/TeamSectionClient";
import { GiftcardBoxSection } from "@/components/GiftcardBoxSection";
import {
  HomeFaqSection,
  HomeGallerySection,
  HomeHeroSalonVisual,
  HomeHeroTextClient,
  HomeLocationSection,
} from "@/components/HomeDynamicSections";
import { NEGOCIO_LUMICA, SERVICIOS_LUMICA } from "@/lib/data";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      <Navbar />

      <main className="flex-1">
        {/* ================= 1. HERO SALÓN DE BELLEZA (Imágenes primero en celular) ================= */}
        <section className="bg-lumica-hero border-b border-gray-100/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-8 lg:pt-14 lg:pb-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-center">
              <HomeHeroTextClient />
              <HomeHeroSalonVisual />
            </div>

            {/* Indicador sutil en PC para bajar a los servicios */}
            <div className="hidden lg:flex mt-10 justify-center">
              <Link
                href="#servicios"
                className="inline-flex items-center gap-2 text-xs font-semibold text-lumica-600 hover:text-lumica-700 transition-colors"
              >
                Bajar para ver servicios y precios
                <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
              </Link>
            </div>
          </div>
        </section>

        {/* ================= 2. SERVICIOS Y PRECIOS ================= */}
        <section id="servicios" className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-10 sm:pt-20 sm:pb-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-lumica-500">
                PRECIOS CLAROS, SIN SORPRESAS
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-ink">
                Servicios y precios en {NEGOCIO_LUMICA.ciudad}
              </h2>
              <p className="mt-2 text-sm text-ink-muted max-w-xl">
                Lifting de pestañas, laminado de cejas y esmaltado permanente en{" "}
                {NEGOCIO_LUMICA.ciudad}: revisa el precio, la duración y reserva online.
              </p>
            </div>
            <Link
              href="/reservar"
              className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white hover:border-lumica-300 hover:text-lumica-600 text-ink text-xs sm:text-sm font-semibold px-5 py-2.5 transition-all self-start sm:self-auto"
            >
              Reservar
            </Link>
          </div>

          <ServicesCatalog servicios={SERVICIOS_LUMICA} />
        </section>

        {/* ================= 3. GIFTCARDS (Cuadrito Regalito interactivo) ================= */}
        <GiftcardBoxSection />

        {/* ================= 4. RESERVA ONLINE EN 3 PASOS ================= */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="text-center max-w-xl mx-auto">
            <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-lumica-500">
              RESERVA ONLINE
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-ink">
              Agenda tu hora en 3 pasos
            </h2>
          </div>

          <div className="mt-9 grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                num: "1",
                title: "Elige tu servicio",
                desc: "Ves el precio y cuánto dura antes de reservar.",
              },
              {
                num: "2",
                title: "Escoge día y hora",
                desc: "Solo te mostramos las horas que de verdad están libres.",
              },
              {
                num: "3",
                title: "Listo",
                desc: "Te llega la confirmación inmediata y aviso por WhatsApp, sin llamadas.",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-2xl bg-white border border-gray-200/80 p-6 shadow-xs hover:border-lumica-200 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-lumica-500 text-white text-sm font-bold flex items-center justify-center shadow-sm">
                  {step.num}
                </div>
                <h3 className="mt-4 font-semibold text-base text-ink">{step.title}</h3>
                <p className="mt-1.5 text-xs sm:text-sm text-ink-muted leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ================= 5. UBICACIÓN / ENCUÉNTRANOS (Google Maps) ================= */}
        <HomeLocationSection />

        {/* ================= 6. PREGUNTAS FRECUENTES ================= */}
        <HomeFaqSection />

        {/* ================= 7. GALERÍA DE SERVICIOS EN IMÁGENES ================= */}
        <HomeGallerySection />

        {/* ================= 8. EL EQUIPO DE LUMICA BEAUTY ================= */}
        <section id="equipo" className="bg-white border-t border-gray-100 py-14 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-xl mx-auto">
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-lumica-500">
                QUIÉN TE ATIENDE
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-ink">
                El equipo de {NEGOCIO_LUMICA.nombre}
              </h2>
            </div>

            <TeamSectionClient />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
