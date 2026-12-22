"use client";

import { CheckCircle2 } from "lucide-react";

interface ChileanPhoneInputProps {
  value: string; // solo los 9 dígitos (ej. 987654321)
  onChange: (digits9: string) => void;
  label?: string;
  required?: boolean;
  placeholder?: string;
  onEnter?: () => void;
}

/**
 * Input de celular chileno (+56 + exactamente 9 dígitos, ej: 9 8765 4321)
 * - Prefijo fijo "+56"
 * - Máximo 9 dígitos exactos
 * - Indicador limpio "X/9" y estado verde dentro de la cápsula al completar
 */
export function ChileanPhoneInput({
  value,
  onChange,
  label = "WhatsApp",
  required = true,
  placeholder = "Ej: 9 8765 4321",
  onEnter,
}: ChileanPhoneInputProps) {
  const digits = value.replace(/\D/g, "").slice(0, 9);
  const formatted =
    digits.length > 5
      ? `${digits.slice(0, 1)} ${digits.slice(1, 5)} ${digits.slice(5)}`
      : digits.length > 1
      ? `${digits.slice(0, 1)} ${digits.slice(1)}`
      : digits;

  const count = digits.length;
  const complete = count === 9;

  function handleChange(raw: string) {
    let cleaned = raw.replace(/\D/g, "");
    // Si pegan con +56 adelante (11 dígitos), quitamos el 56 automáticamente
    if (cleaned.length >= 11 && cleaned.startsWith("56")) {
      cleaned = cleaned.slice(2);
    }
    onChange(cleaned.slice(0, 9));
  }

  return (
    <div>
      {label && (
        <label className="block text-xs font-semibold text-ink mb-1">
          {label} {required ? "*" : "(opcional)"}
        </label>
      )}

      <div
        className={`flex rounded-xl border overflow-hidden transition-all ${
          complete
            ? "border-emerald-500 ring-2 ring-emerald-100 bg-emerald-50/20"
            : "border-gray-200 focus-within:border-lumica-400 focus-within:ring-2 focus-within:ring-lumica-100 bg-white"
        }`}
      >
        <span
          className={`px-3 py-2.5 text-xs font-bold border-r flex items-center shrink-0 select-none ${
            complete
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-gray-50 text-ink border-gray-200"
          }`}
        >
          +56
        </span>
        <input
          type="tel"
          inputMode="numeric"
          value={formatted}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && onEnter) {
              e.preventDefault();
              onEnter();
            }
          }}
          placeholder={placeholder}
          maxLength={11}
          className="flex-1 min-w-0 px-3 py-2.5 text-sm font-semibold tracking-wide text-ink placeholder:font-normal placeholder:text-ink-subtle outline-none bg-transparent"
        />
        <span
          className={`px-2.5 flex items-center gap-1 text-[11px] font-bold shrink-0 ${
            complete ? "text-emerald-700 bg-emerald-50" : "text-ink-subtle"
          }`}
        >
          {complete && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
          <span>{count}/9</span>
        </span>
      </div>
    </div>
  );
}
