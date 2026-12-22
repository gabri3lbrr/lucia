import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FAQS_LUMICA } from "@/lib/data";

export const metadata: Metadata = {
  title: "Preguntas Frecuentes sobre Lifting, Cejas y Reservas",
  description:
    "Resuelve tus dudas sobre cuidados previos y posteriores al Lifting de pestañas, Técnica Coreana, laminado de cejas, giftcards y políticas de reserva en Lumica Beauty.",
  alternates: { canonical: "/preguntas-frecuentes" },
};

export default function PreguntasFrecuentesPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS_LUMICA.map((item) => ({
      "@type": "Question",
      name: item.pregunta,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.respuesta,
      },
    })),
  };

  return (
    <div className="min-h-screen flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16">
        <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-lumica-500">
          AYUDA Y CUIDADOS
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-bold text-ink">
          Preguntas frecuentes
        </h1>
        <p className="mt-3 text-sm sm:text-base text-ink-muted">
          Todo lo que necesitas saber antes de venir a tu sesión en Lumica Beauty 🎀.
        </p>

        <div className="mt-10 space-y-4">
          {FAQS_LUMICA.map((faq) => (
            <details
              key={faq.pregunta}
              open
              className="group rounded-2xl bg-white border border-gray-200/80 p-6 shadow-xs open:border-lumica-200 transition-colors"
            >
              <summary className="cursor-pointer list-none font-semibold text-base text-ink flex items-center justify-between gap-4">
                <span>{faq.pregunta}</span>
                <span className="text-lumica-500 font-bold text-lg shrink-0">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{faq.respuesta}</p>
            </details>
          ))}
        </div>

        <div className="mt-12 rounded-3xl bg-lumica-50 border border-lumica-200/80 p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-ink">¿Lista para agendar tu hora?</h2>
            <p className="text-sm text-ink-muted mt-1">
              Revisa la disponibilidad real de esta semana en pocos segundos.
            </p>
          </div>
          <Link
            href="/reservar"
            className="inline-flex items-center justify-center rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-sm font-semibold px-6 py-3 shadow-pink shrink-0"
          >
            Reservar ahora
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
