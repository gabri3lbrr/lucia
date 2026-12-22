import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ServicesCatalog } from "@/components/ServicesCatalog";
import { NEGOCIO_LUMICA, SERVICIOS_LUMICA } from "@/lib/data";

export const metadata: Metadata = {
  title: "Servicios y Precios de Lifting, Cejas y Manicure en Ovalle",
  description:
    "Conoce los 15 servicios de Lumica Beauty en Ovalle: Lifting de pestañas clásico y Técnica Coreana, laminado de cejas y esmaltado permanente. Reserva online.",
  alternates: { canonical: "/servicios" },
};

export default function ServiciosPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-lumica-500">
              CATÁLOGO COMPLETO · {NEGOCIO_LUMICA.ciudad.toUpperCase()}
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-bold text-ink">
              Servicios y precios
            </h1>
            <p className="mt-3 text-sm sm:text-base text-ink-muted max-w-2xl">
              Cada tratamiento tiene su ficha detallada optimizada para buscadores, duración exacta y
              reserva directa con disponibilidad en tiempo real.
            </p>
          </div>
          <Link
            href="/reservar"
            className="inline-flex items-center justify-center rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-sm font-semibold px-5 py-3 shadow-pink shrink-0 self-start sm:self-auto"
          >
            Reservar mi hora
          </Link>
        </div>

        <ServicesCatalog servicios={SERVICIOS_LUMICA} />
      </main>
      <Footer />
    </div>
  );
}
