import Link from "next/link";
import { LumicaWordmark } from "./LumicaCrest";
import { NEGOCIO_LUMICA } from "@/lib/data";

export function Footer() {
  return (
    <footer className="bg-white border-t border-gray-100 mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
        <Link href="/" className="flex items-center">
          <LumicaWordmark size="sm" />
        </Link>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <Link href="/servicios" className="hover:text-lumica-600 transition-colors">
            Servicios
          </Link>
          <Link href="/giftcards" className="hover:text-lumica-600 transition-colors">
            Giftcards
          </Link>
          <Link href="/ubicacion" className="hover:text-lumica-600 transition-colors">
            Ubicación
          </Link>
          <Link href="/preguntas-frecuentes" className="hover:text-lumica-600 transition-colors">
            Preguntas frecuentes
          </Link>
          <Link href="/admin" className="hover:text-lumica-600 transition-colors">
            Panel Admin
          </Link>
        </div>

        <p className="text-center sm:text-right text-[11px] text-ink-subtle">
          © 2026 {NEGOCIO_LUMICA.nombreConEmoji} · Salón de belleza en {NEGOCIO_LUMICA.ciudad} ·{" "}
          <span className="text-lumica-500">Demo Arquitectura Híbrida</span>
        </p>
      </div>
    </footer>
  );
}
