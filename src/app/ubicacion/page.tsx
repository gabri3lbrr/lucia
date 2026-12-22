import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Clock, Phone, Mail, Navigation, MessageCircle } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { NEGOCIO_LUMICA } from "@/lib/data";

export const metadata: Metadata = {
  title: "Ubicación y Horarios en Ovalle",
  description:
    "Visítanos en Miguel Aguirre #373, Ovalle, Región de Coquimbo. Atención de lunes a sábado de 08:30 a 20:00 hrs. Reserva tu hora online.",
  alternates: { canonical: "/ubicacion" },
};

export default function UbicacionPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16">
        <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-lumica-500">
          CÓMO LLEGAR
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-bold text-ink">
          Encuéntranos en {NEGOCIO_LUMICA.ciudad}
        </h1>
        <p className="mt-3 text-sm sm:text-base text-ink-muted max-w-2xl">
          Nuestro estudio está ubicado en pleno centro de Ovalle con fácil acceso peatonal y
          estacionamiento cercano. Atendemos exclusivamente con hora agendada.
        </p>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-3xl bg-white border border-gray-200/80 p-7 shadow-card space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-lumica-50 text-lumica-500 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">
                  Dirección
                </p>
                <p className="font-semibold text-ink mt-0.5">{NEGOCIO_LUMICA.direccion}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-lumica-50 text-lumica-500 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">
                  Horario de atención
                </p>
                <p className="font-semibold text-ink mt-0.5">{NEGOCIO_LUMICA.horarioResumen}</p>
                <p className="text-xs text-ink-muted mt-0.5">Domingos cerrado</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-lumica-50 text-lumica-500 flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">
                  Teléfono / WhatsApp
                </p>
                <p className="font-semibold text-ink mt-0.5">{NEGOCIO_LUMICA.telefonoDisplay}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-lumica-50 text-lumica-500 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-ink-subtle uppercase tracking-wider">
                  Correo
                </p>
                <p className="font-semibold text-ink mt-0.5">{NEGOCIO_LUMICA.correo}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex flex-wrap gap-3">
              <Link
                href="/reservar"
                className="flex-1 inline-flex items-center justify-center rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-sm font-semibold px-4 py-3 shadow-pink"
              >
                Reservar mi hora
              </Link>
              <a
                href={`https://wa.me/${NEGOCIO_LUMICA.telefonoAdmin}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 hover:border-lumica-300 text-ink text-sm font-medium px-4 py-3"
              >
                <MessageCircle className="w-4 h-4 text-emerald-500" />
                WhatsApp
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-gray-200/80 shadow-card bg-white flex flex-col">
            <div className="px-4 py-3 border-b border-gray-100 bg-lumica-50/50 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink">
                Google Maps · Miguel Aguirre #373, Ovalle
              </span>
              <a
                href="https://www.google.com/maps/dir/?api=1&destination=Miguel+Aguirre+373,+Ovalle,+Chile"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-semibold px-3.5 py-2 shadow-pink shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" /> Cómo llegar
              </a>
            </div>
            <div className="relative w-full h-[340px] sm:h-[400px] lg:flex-1 bg-gray-100">
              <iframe
                title="Mapa Lumica Beauty Ovalle — Google Maps"
                src="https://maps.google.com/maps?q=Miguel%20Aguirre%20373%2C%20Ovalle%2C%20Coquimbo%2C%20Chile&t=&z=16&ie=UTF8&iwloc=&output=embed"
                className="absolute inset-0 w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
