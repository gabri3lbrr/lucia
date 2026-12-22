"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MonitorSmartphone,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { NEGOCIO_LUMICA } from "@/lib/data";
import {
  DemoStoreState,
  changeAdminPassword,
  startSingleAdminSession,
  updateAdminSecuritySettings,
} from "@/lib/demo-store";
import { ConfirmDialogState } from "./ConfirmActionModal";

interface AdminSecurityPanelProps {
  store: DemoStoreState;
  currentSessionId: string | null;
  onSessionRotated: (newSessionId: string, nextState: DemoStoreState) => void;
  onUpdate: (next: DemoStoreState) => void;
  onToast: (msg: string) => void;
  onRequestConfirm: (dialog: ConfirmDialogState) => void;
}

export function AdminSecurityPanel({
  store,
  currentSessionId,
  onSessionRotated,
  onUpdate,
  onToast,
  onRequestConfirm,
}: AdminSecurityPanelProps) {
  const sec = store.adminSecurity;

  const [showChangeForm, setShowChangeForm] = useState(false);
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const hasMinLen = newPwd.length >= 8;
  const hasLetterAndNum = /[A-Za-z]/.test(newPwd) && /[0-9]/.test(newPwd);
  const passwordsMatch = newPwd.length > 0 && newPwd === confirmPwd;

  function handleSubmitPasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!currentPwd) {
      setFormError("Debes ingresar tu contraseña actual para confirmar tu identidad.");
      return;
    }
    if (!hasMinLen) {
      setFormError("La nueva contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (!passwordsMatch) {
      setFormError("La confirmación de contraseña no coincide con la nueva contraseña.");
      return;
    }

    onRequestConfirm({
      title: "¿Cambiar contraseña de administrador?",
      message:
        "Al guardar la nueva contraseña, cualquier otra sesión abierta en otro dispositivo o pestaña se cerrará automáticamente por seguridad. Confirma, ¿sí o no?",
      variant: "edit",
      confirmLabel: "Sí, cambiar contraseña",
      onConfirm: () => {
        const res = changeAdminPassword(currentPwd, newPwd, confirmPwd);
        if (!res.ok) {
          setFormError(res.error);
          return;
        }
        onSessionRotated(res.sessionId, res.state);
        setCurrentPwd("");
        setNewPwd("");
        setConfirmPwd("");
        setShowChangeForm(false);
        onToast("Contraseña actualizada y sesión única renovada.");
      },
    });
  }

  function handleRevokeOtherSessions() {
    onRequestConfirm({
      title: "¿Cerrar todas las demás sesiones?",
      message:
        "Se generará un nuevo token de sesión única para este dispositivo y cualquier otra pestaña o celular abierto se desconectará al instante. ¿Confirmas?",
      variant: "edit",
      confirmLabel: "Sí, renovar sesión única",
      onConfirm: () => {
        const { sessionId, state } = startSingleAdminSession();
        onSessionRotated(sessionId, state);
        onToast("Sesión renovada. Cualquier otra pestaña admin fue desconectada.");
      },
    });
  }

  return (
    <div className="space-y-5">
      {/* ================= 1. DATOS DE ACCESO DE LUCÍA (CONTRASEÑA CENSURADA) ================= */}
      <section className="rounded-2xl bg-white border border-gray-200/80 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
              <ShieldCheck className="w-3.5 h-3.5" /> SEGURIDAD DE ADMINISTRADORA
            </p>
            <h2 className="mt-1 font-serif text-xl sm:text-2xl font-bold text-ink">
              Cuenta y contraseña de {NEGOCIO_LUMICA.especialista.nombre}
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Tu contraseña siempre se guarda cifrada (en producción con bcrypt/Argon2) y nunca se
              muestra en texto visible.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold px-3 py-1">
            <Lock className="w-3.5 h-3.5" /> Acceso 1 factor protegido
          </span>
        </div>

        {/* Datos actuales con contraseña censurada */}
        <div className="rounded-2xl bg-[#FAFAFC] border border-gray-200/80 divide-y divide-gray-200/70 text-xs sm:text-sm">
          <div className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                Correo administradora
              </p>
              <p className="font-bold text-ink mt-0.5">{sec.adminEmail}</p>
            </div>
            <span className="rounded-full bg-lumica-50 border border-lumica-200 text-lumica-700 text-[11px] font-bold px-2.5 py-0.5">
              Rol: Propietaria / Admin
            </span>
          </div>

          <div className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                Contraseña actual
              </p>
              <p className="font-mono text-base font-bold tracking-[0.25em] text-ink mt-0.5 select-none">
                ••••••••••••
              </p>
              <p className="text-[11px] text-ink-muted mt-0.5">
                {sec.lastPasswordChange
                  ? `Último cambio: ${new Date(sec.lastPasswordChange).toLocaleString("es-CL")}`
                  : "Contraseña inicial activa (recomendado cambiarla antes de publicar)"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowChangeForm((v) => !v);
                setFormError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs font-bold px-4 py-2.5 shadow-pink transition-all"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {showChangeForm ? "Cancelar cambio" : "Cambiar contraseña"}
            </button>
          </div>
        </div>

        {/* Formulario: contraseña actual + doble contraseña nueva para confirmar */}
        {showChangeForm && (
          <form
            onSubmit={handleSubmitPasswordChange}
            className="rounded-2xl bg-lumica-50/50 border-2 border-lumica-200 p-5 space-y-4 text-xs"
          >
            <div>
              <h3 className="font-serif text-lg font-bold text-ink">
                Cambiar contraseña de administrador
              </h3>
              <p className="text-xs text-ink-muted">
                Por seguridad debes confirmar tu contraseña actual y escribir la nueva contraseña dos
                veces.
              </p>
            </div>

            <div className="space-y-3.5 max-w-lg">
              {/* Contraseña actual */}
              <div>
                <label className="block font-semibold text-ink mb-1">
                  1. Contraseña actual *
                </label>
                <div className="relative">
                  <input
                    type={showCurrent ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={currentPwd}
                    onChange={(e) => {
                      setCurrentPwd(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="Escribe tu contraseña actual"
                    className="w-full rounded-xl border border-gray-200 bg-white pr-10 pl-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                    aria-label="Mostrar u ocultar contraseña actual"
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Nueva contraseña */}
              <div>
                <label className="block font-semibold text-ink mb-1">
                  2. Nueva contraseña *
                </label>
                <div className="relative">
                  <input
                    type={showNew ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={newPwd}
                    onChange={(e) => {
                      setNewPwd(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="Mínimo 8 caracteres (letras y números)"
                    className={`w-full rounded-xl border bg-white pr-10 pl-3.5 py-2.5 text-sm outline-none transition-colors ${
                      hasMinLen && hasLetterAndNum
                        ? "border-emerald-400"
                        : "border-gray-200 focus:border-lumica-400"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                    aria-label="Mostrar u ocultar nueva contraseña"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-3 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      hasMinLen ? "text-emerald-600" : "text-ink-subtle"
                    }`}
                  >
                    {hasMinLen ? <CheckCircle2 className="w-3.5 h-3.5" /> : "○"} Mínimo 8 caracteres
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      hasLetterAndNum ? "text-emerald-600" : "text-ink-subtle"
                    }`}
                  >
                    {hasLetterAndNum ? <CheckCircle2 className="w-3.5 h-3.5" /> : "○"} Letras y
                    números
                  </span>
                </div>
              </div>

              {/* Confirmar nueva contraseña (doble contraseña) */}
              <div>
                <label className="block font-semibold text-ink mb-1">
                  3. Confirmar nueva contraseña *
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={confirmPwd}
                    onChange={(e) => {
                      setConfirmPwd(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="Repite la nueva contraseña"
                    className={`w-full rounded-xl border bg-white pr-10 pl-3.5 py-2.5 text-sm outline-none transition-colors ${
                      confirmPwd.length === 0
                        ? "border-gray-200 focus:border-lumica-400"
                        : passwordsMatch
                        ? "border-emerald-400"
                        : "border-rose-400"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                    aria-label="Mostrar u ocultar confirmación"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {confirmPwd.length > 0 && (
                  <p
                    className={`mt-1 text-[11px] font-semibold inline-flex items-center gap-1 ${
                      passwordsMatch ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {passwordsMatch ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Las contraseñas coinciden
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" /> Las contraseñas no coinciden
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>

            {formError && (
              <p className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold px-6 py-2.5 text-xs sm:text-sm shadow-pink"
            >
              Guardar nueva contraseña
            </button>
          </form>
        )}
      </section>

      {/* ================= 2. SESIÓN ÚNICA ACTIVA (1 SOLA SESIÓN A LA VEZ) ================= */}
      <section className="rounded-2xl bg-white border border-gray-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
              <MonitorSmartphone className="w-3.5 h-3.5" /> CONTROL DE SESIÓN ÚNICA
            </p>
            <h3 className="mt-1 font-serif text-xl font-bold text-ink">
              Solo 1 sesión de administradora abierta a la vez
            </h3>
            <p className="text-xs text-ink-muted mt-0.5 max-w-xl">
              Si alguien inicia sesión con la cuenta de Lucía desde otro celular o pestaña, la
              sesión anterior se expulsa automáticamente al instante.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-bold text-emerald-700 cursor-pointer">
            <input
              type="checkbox"
              checked={sec.singleSessionOnly}
              onChange={(e) => {
                onUpdate(updateAdminSecuritySettings({ singleSessionOnly: e.target.checked }));
                onToast(
                  e.target.checked
                    ? "Protección de sesión única activada."
                    : "Se permiten múltiples sesiones simultáneas."
                );
              }}
              className="accent-emerald-600"
            />
            {sec.singleSessionOnly ? "Sesión única activa" : "Múltiples sesiones"}
          </label>
        </div>

        <div className="rounded-xl bg-[#FAFAFC] border border-gray-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-bold text-ink">
              Sesión actual:{" "}
              <code className="font-mono text-lumica-600 bg-white border border-lumica-200 px-2 py-0.5 rounded">
                {currentSessionId || sec.activeSessionId || "SES-ACTIVA"}
              </code>
            </p>
            <p className="text-ink-muted mt-1">
              Puedes probarlo ahora mismo: abre <code className="font-mono">/admin</code> en otra
              pestaña, inicia sesión y verás cómo esta pestaña se cierra automáticamente.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRevokeOtherSessions}
            className="rounded-xl border border-lumica-200 bg-white hover:bg-lumica-50 text-lumica-700 font-bold px-4 py-2.5 shrink-0"
          >
            Cerrar otras sesiones
          </button>
        </div>

        <div className="rounded-xl bg-lumica-50/50 border border-lumica-100 p-3.5 text-[11px] text-ink-muted leading-relaxed">
          <strong className="text-ink">Autenticación actual:</strong> 1 factor (Correo + Contraseña)
          para mantener el acceso ágil. Cuando el sistema salga a producción con clientes reales,
          puedes activar opcionalmente <strong>2FA (código temporal por Google Authenticator)</strong>{" "}
          o <strong>Passkey / Face ID</strong> solo para el panel <code className="font-mono">/admin</code>.
        </div>
      </section>
    </div>
  );
}
