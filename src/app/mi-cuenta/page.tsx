import type { Metadata } from "next";
import { ClientPortal } from "@/components/ClientPortal";

export const metadata: Metadata = {
  title: "Mi Cuenta — Club Lumica Puntos y Reservas",
  description:
    "Inicia sesión en Lumica Beauty para revisar tus reservas, canjear puntos, acceder a ofertas exclusivas y gestionar tus datos.",
  robots: { index: false, follow: false },
};

export default function MiCuentaPage() {
  return <ClientPortal />;
}
