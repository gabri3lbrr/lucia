import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface BackButtonProps {
  href?: string;
  label?: string;
}

/**
 * Botón de regreso de alta visibilidad:
 * Flecha blanca dentro de círculo rosado Lumica + etiqueta legible en móvil y escritorio.
 */
export function BackButton({ href = "/", label = "Volver a Lumica Beauty" }: BackButtonProps) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="group inline-flex items-center gap-3 rounded-full bg-white/95 hover:bg-lumica-50 border border-lumica-200 pl-1.5 pr-4 py-1.5 shadow-md shadow-lumica-500/10 transition-all active:scale-[0.98]"
    >
      <span className="w-10 h-10 rounded-full bg-lumica-500 group-hover:bg-lumica-600 text-white flex items-center justify-center shadow-pink shrink-0 transition-transform group-hover:-translate-x-0.5">
        <ArrowLeft className="w-5 h-5" strokeWidth={2.5} />
      </span>
      <span className="text-xs sm:text-sm font-bold text-ink group-hover:text-lumica-600 transition-colors">
        {label}
      </span>
    </Link>
  );
}
