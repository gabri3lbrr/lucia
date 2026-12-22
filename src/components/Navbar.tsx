import Link from "next/link";
import { LumicaWordmark } from "./LumicaCrest";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <Link href="/" className="flex items-center group shrink-0 whitespace-nowrap py-1">
          <LumicaWordmark size="md" className="transition-transform group-hover:scale-[1.03]" />
        </Link>

        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-ink-muted whitespace-nowrap">
          <Link href="/#servicios" className="hover:text-lumica-600 transition-colors">
            Servicios
          </Link>
          <Link href="/#equipo" className="hover:text-lumica-600 transition-colors">
            Equipo
          </Link>
          <Link href="/giftcards" className="hover:text-lumica-600 transition-colors">
            Giftcards
          </Link>
          <Link href="/ubicacion" className="hover:text-lumica-600 transition-colors">
            Ubicación
          </Link>
          <Link href="/preguntas-frecuentes" className="hover:text-lumica-600 transition-colors">
            FAQ
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0 whitespace-nowrap">
          <Link
            href="/mi-cuenta"
            className="text-xs sm:text-sm font-medium text-ink-muted hover:text-lumica-600 transition-colors px-1.5 py-1"
          >
            Ingresar
          </Link>
          <Link
            href="/admin"
            className="hidden sm:inline-block text-xs font-medium text-ink-subtle hover:text-ink transition-colors"
          >
            Admin
          </Link>
          <Link
            href="/reservar"
            prefetch={true}
            className="inline-flex items-center justify-center rounded-xl bg-lumica-500 hover:bg-lumica-600 active:scale-[0.99] text-white text-xs sm:text-sm font-semibold px-3.5 sm:px-4 py-2 sm:py-2.5 shadow-pink transition-all"
          >
            Reservar
          </Link>
        </div>
      </div>
    </header>
  );
}
