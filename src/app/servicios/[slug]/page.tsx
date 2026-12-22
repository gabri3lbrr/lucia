import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, CheckCircle2, Sparkles, Star, Calendar } from "lucide-react";
import { BackButton } from "@/components/BackButton";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  NEGOCIO_LUMICA,
  SERVICIOS_LUMICA,
  formatCLP,
  getServiceBySlug,
} from "@/lib/data";

export function generateStaticParams() {
  return SERVICIOS_LUMICA.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const servicio = getServiceBySlug(slug);
  if (!servicio) {
    return { title: "Servicio no encontrado" };
  }
  return {
    title: `${servicio.nombre} en Ovalle (${formatCLP(servicio.precio)})`,
    description: `${servicio.descripcionCompleta} Duración: ${servicio.duracion_min} min. Reserva online en Lumica Beauty, Ovalle.`,
    alternates: { canonical: `/servicios/${servicio.slug}` },
  };
}

export default async function ServicioDetallePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const servicio = getServiceBySlug(slug);
  if (!servicio) notFound();

  const relacionados = SERVICIOS_LUMICA.filter((s) => s.id !== servicio.id).slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-14">
        <BackButton href="/servicios" label="Volver a todos los servicios" />

        <div className="mt-6 rounded-3xl bg-white border border-lumica-100 shadow-card p-7 sm:p-10">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="rounded-full bg-lumica-50 border border-lumica-200 text-lumica-600 text-xs font-semibold px-3 py-0.5">
              {servicio.categoria}
            </span>
            {servicio.recomendado && (
              <span className="inline-flex items-center gap-1 rounded-full bg-lumica-500 text-white text-xs font-semibold px-3 py-0.5">
                <Star className="w-3 h-3 fill-current" /> Recomendado
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 text-ink-muted text-xs font-medium px-3 py-0.5">
              <Clock className="w-3.5 h-3.5 text-lumica-500" /> {servicio.duracion_min} minutos
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
            {servicio.nombre}
          </h1>

          <p className="mt-4 text-sm sm:text-base leading-relaxed text-ink-muted max-w-3xl">
            {servicio.descripcionCompleta}
          </p>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {servicio.mostrarIncluye !== false && servicio.incluye.length > 0 && (
              <div className="md:col-span-7 rounded-2xl bg-lumica-50/70 border border-lumica-100 p-6">
                <h2 className="text-xs font-bold tracking-[0.16em] uppercase text-lumica-600 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> Qué incluye tu sesión
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {servicio.incluye.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-ink">
                      <CheckCircle2 className="w-4 h-4 text-lumica-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="md:col-span-5 rounded-2xl bg-white border-2 border-lumica-200 p-6 shadow-soft">
              <p className="text-xs font-medium text-ink-subtle">Valor del servicio</p>
              <p className="mt-1 font-serif text-4xl font-bold text-lumica-500">
                {formatCLP(servicio.precio)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Atiende: <strong>{NEGOCIO_LUMICA.especialista.nombre}</strong> · Ovalle
              </p>

              <Link
                href={`/reservar?servicio=${servicio.id}`}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-semibold text-sm px-5 py-3.5 shadow-pink transition-all"
              >
                <Calendar className="w-4 h-4" />
                Reservar este servicio
              </Link>
              <Link
                href={`/giftcards?servicio=${servicio.id}`}
                className="mt-2.5 w-full inline-flex items-center justify-center rounded-xl border border-lumica-200 hover:bg-lumica-50 text-lumica-600 font-semibold text-xs px-4 py-2.5 transition-all"
              >
                Regalar como Giftcard 🎁
              </Link>
            </div>
          </div>
        </div>

        {/* Related Services */}
        <section className="mt-12">
          <h2 className="font-serif text-2xl font-bold text-ink mb-5">
            Otros servicios que te pueden encantar
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relacionados.map((r) => (
              <Link
                key={r.id}
                href={`/servicios/${r.slug}`}
                className="rounded-2xl bg-white border border-gray-200/80 hover:border-lumica-300 p-5 transition-all flex flex-col justify-between"
              >
                <div>
                  <p className="font-semibold text-sm text-ink">{r.nombre}</p>
                  <p className="text-xs text-ink-subtle mt-1">{r.duracion_min} min</p>
                </div>
                <p className="mt-4 font-serif text-lg font-bold text-lumica-500">
                  {formatCLP(r.precio)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
