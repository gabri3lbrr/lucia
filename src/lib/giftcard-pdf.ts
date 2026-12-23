"use client";

import { GiftcardSolicitud, NEGOCIO_LUMICA } from "./data";

/**
 * Abre una ventana de impresión limpia con diseño vectorial de la Giftcard
 * (efecto agüita rosada, sin mostrar el precio del regalo) para guardar directamente como PDF.
 */
export function openPrintableGiftcardPdf(gc: GiftcardSolicitud) {
  if (typeof window === "undefined") return;
  const win = window.open("", "_blank", "width=760,height=560");
  if (!win) return;

  const html = `<!doctype html>
<html lang="es-CL">
<head>
  <meta charset="utf-8" />
  <title>Giftcard ${gc.codigo} — ${NEGOCIO_LUMICA.nombre}</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    body { margin: 0; padding: 32px; background: #FFF5F9; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
    .card {
      width: 100%; max-width: 580px; border-radius: 28px; padding: 36px;
      background:
        radial-gradient(120% 90% at 15% 12%, rgba(255, 228, 240, 0.55) 0%, rgba(255, 228, 240, 0) 48%),
        radial-gradient(95% 85% at 88% 85%, rgba(190, 24, 93, 0.42) 0%, rgba(190, 24, 93, 0) 58%),
        linear-gradient(135deg, #F9A8D4 0%, #F472B6 38%, #EC4899 70%, #DB2777 100%);
      color: #fff; box-shadow: 0 24px 60px -15px rgba(219, 39, 119, 0.45);
      position: relative; overflow: hidden;
    }
    .water-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; opacity: 0.42; }
    .content { position: relative; z-index: 2; }
    .top { display: flex; justify-content: space-between; align-items: center; }
    .brand { font-family: Georgia, serif; font-weight: 800; font-size: 20px; letter-spacing: 0.02em; }
    .tag { letter-spacing: 0.24em; font-size: 11px; font-weight: 700; opacity: 0.92; background: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.35); border-radius: 999px; padding: 4px 12px; }
    h1 { margin: 24px 0 14px; font-family: Georgia, serif; font-size: 28px; line-height: 1.18; }
    .meta { font-size: 14px; line-height: 1.75; opacity: 0.96; }
    .msg { margin-top: 10px; font-style: italic; opacity: 0.94; font-size: 13.5px; }
    .code-box { margin-top: 26px; border: 2px dashed rgba(255,255,255,0.65); background: rgba(255,255,255,0.18); border-radius: 18px; padding: 16px; text-align: center; }
    .code-lbl { font-size: 10px; letter-spacing: 0.25em; opacity: 0.88; }
    .code-val { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 24px; font-weight: 800; letter-spacing: 0.16em; margin-top: 4px; }
    .footer { margin-top: 20px; font-size: 11px; opacity: 0.9; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
    .actions { margin-top: 24px; display: flex; gap: 12px; }
    .btn { background: #F0529C; color: #fff; border: 0; border-radius: 12px; padding: 12px 22px; font-weight: 700; cursor: pointer; font-size: 14px; }
    @media print { body { background: #fff; padding: 0; } .actions { display: none; } .card { box-shadow: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="card">
    <svg class="water-svg" viewBox="0 0 600 360" preserveAspectRatio="none">
      <path d="M0,78 C95,38 175,112 285,72 C395,32 485,102 600,62 L600,0 L0,0 Z" fill="#FFFFFF" fill-opacity="0.45" />
      <path d="M0,196 C120,152 215,232 330,188 C445,144 515,216 600,178 L600,248 C485,286 390,214 280,256 C170,298 90,236 0,268 Z" fill="#FFFFFF" fill-opacity="0.18" />
      <path d="M0,292 C110,252 200,322 320,282 C435,244 510,308 600,268 L600,360 L0,360 Z" fill="#FFFFFF" fill-opacity="0.28" />
      <path d="M0,126 C140,162 245,94 375,134 C480,166 545,118 600,136" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="2.4" fill="none" />
    </svg>
    <div class="content">
      <div class="top">
        <div class="brand">${NEGOCIO_LUMICA.nombre}</div>
        <div class="tag">GIFTCARD</div>
      </div>
      <h1>${gc.servicio_nombre}</h1>
      <div class="meta">
        <div>Para: <strong>${gc.para_nombre}</strong></div>
        <div>De: <strong>${gc.de_nombre}</strong></div>
        ${gc.mensaje ? `<div class="msg">“${gc.mensaje}”</div>` : ""}
      </div>
      <div class="code-box">
        <div class="code-lbl">CÓDIGO DE REGALO</div>
        <div class="code-val">${gc.codigo}</div>
      </div>
      <div class="footer">
        <span>${NEGOCIO_LUMICA.direccion}</span>
        <span>Vigencia: 1 mes · WhatsApp ${NEGOCIO_LUMICA.telefonoDisplay}</span>
      </div>
    </div>
  </div>
  <div class="actions">
    <button class="btn" onclick="window.print()">Guardar como PDF / Imprimir</button>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}
