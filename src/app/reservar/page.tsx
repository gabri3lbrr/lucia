import { Suspense } from "react";
import type { Metadata } from "next";
import { BookingWizard } from "@/components/BookingWizard";

export const metadata: Metadata = {
  title: "Reserva tu hora online",
  description:
    "Agenda tu cita en Lumica Beauty (Ovalle) en segundos. Elige servicio, día y bloque horario en tiempo real sin crear cuenta.",
  robots: { index: true, follow: true },
};

export default function ReservarPage() {
  return (
    <main className="min-h-screen bg-[#FAFAFC]">
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center text-sm text-ink-muted">
            Cargando disponibilidad en tiempo real...
          </div>
        }
      >
        <BookingWizard />
      </Suspense>
    </main>
  );
}
