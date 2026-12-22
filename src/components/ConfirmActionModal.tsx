"use client";

import { AlertTriangle, Check, Edit3, X } from "lucide-react";

export interface ConfirmDialogState {
  title: string;
  message: string;
  variant: "danger" | "edit";
  confirmLabel?: string;
  onConfirm: () => void;
}

interface ConfirmActionModalProps {
  dialog: ConfirmDialogState | null;
  onClose: () => void;
}

/**
 * Modal de seguridad Sí / No para confirmar eliminaciones y ediciones en /admin.
 */
export function ConfirmActionModal({ dialog, onClose }: ConfirmActionModalProps) {
  if (!dialog) return null;

  const isDanger = dialog.variant === "danger";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/50 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className={`w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border-2 space-y-4 ${
          isDanger ? "border-rose-200" : "border-lumica-200"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              isDanger ? "bg-rose-50 text-rose-600" : "bg-lumica-50 text-lumica-600"
            }`}
          >
            {isDanger ? <AlertTriangle className="w-6 h-6" /> : <Edit3 className="w-5 h-5" />}
          </div>
          <div className="flex-1 min-w-0">
            <h3 id="confirm-modal-title" className="font-serif text-xl font-bold text-ink">
              {dialog.title}
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-ink-muted leading-relaxed">
              {dialog.message}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-ink-subtle hover:bg-gray-100 shrink-0"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-gray-200 hover:bg-gray-50 px-5 py-2.5 text-xs sm:text-sm font-semibold text-ink-muted"
          >
            No, cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              dialog.onConfirm();
              onClose();
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-all ${
              isDanger
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-lumica-500 hover:bg-lumica-600 shadow-pink"
            }`}
          >
            <Check className="w-4 h-4" />
            {dialog.confirmLabel ?? (isDanger ? "Sí, eliminar" : "Sí, guardar cambio")}
          </button>
        </div>
      </div>
    </div>
  );
}
