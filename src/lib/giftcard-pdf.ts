"use client";

import { GiftcardSolicitud, NEGOCIO_LUMICA, formatCLP } from "./data";

/**
 * Abre una ventana de impresión limpia con diseño vectorial de la Giftcard
 * para guardar directamente como PDF (funciona en iPhone, Android, Mac y Windows a costo $0).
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
      background: linear-gradient(135deg, #F55EA3 0%, #EC4899 50%, #D63384 100%);
      color: #fff; box-shadow: 0 24px 60px -15px rgba(219, 39, 119, 0.45);
      position: relative; overflow: hidden;
    }
    .top { display: flex; justify-content: space-between; align-items: center; }
    .brand { display: flex; align-items: center; gap: 12px; font-weight: 800; font-size: 18px; }
    .crest { width: 46px; height: 46px; border-radius: 14px; background: #fff; color: #DB2777; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 9px; font-weight: 800; line-height: 1.1; }
    .tag { letter-spacing: 0.24em; font-size: 11px; font-weight: 700; opacity: 0.9; }
    h1 { margin: 26px 0 6px; font-size: 28px; line-height: 1.15; }
    .price { font-size: 17px; font-weight: 700; opacity: 0.95; margin-bottom: 18px; }
    .meta { font-size: 14px; line-height: 1.7; opacity: 0.95; }
    .msg { margin-top: 10px; font-style: italic; opacity: 0.92; font-size: 13px; }
    .code-box { margin-top: 26px; border: 2px dashed rgba(255,255,255,0.65); background: rgba(255,255,255,0.16); border-radius: 18px; padding: 16px; text-align: center; }
    .code-lbl { font-size: 10px; letter-spacing: 0.25em; opacity: 0.85; }
    .code-val { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 24px; font-weight: 800; letter-spacing: 0.16em; margin-top: 4px; }
    .footer { margin-top: 20px; font-size: 11px; opacity: 0.9; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
    .actions { margin-top: 24px; display: flex; gap: 12px; }
    .btn { background: #F0529C; color: #fff; border: 0; border-radius: 12px; padding: 12px 22px; font-weight: 700; cursor: pointer; font-size: 14px; }
    @media print { body { background: #fff; padding: 0; } .actions { display: none; } .card { box-shadow: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="top">
      <div class="brand">
        <div class="crest"><span>LUMICA</span><span>Beauty</span></div>
        <span>${NEGOCIO_LUMICA.nombreConEmoji}</span>
      </div>
      <div class="tag">GIFTCARD</div>
    </div>
    <h1>${gc.servicio_nombre}</h1>
    <div class="price">Valor: ${formatCLP(gc.monto)}</div>
    <div class="meta">
      <div>Para: <strong>${gc.para_nombre}</strong></div>
      <div>De: <strong>${gc.de_nombre}</strong></div>
      ${gc.mensaje ? `<div class="msg">“${gc.mensaje}”</div>` : ""}
    </div>
    <div class="code-box">
      <div class="code-lbl">CÓDIGO CANJEABLE EN /RESERVAR</div>
      <div class="code-val">${gc.codigo}</div>
    </div>
    <div class="footer">
      <span>${NEGOCIO_LUMICA.direccion}</span>
      <span>Vigencia: 1 mes · WhatsApp ${NEGOCIO_LUMICA.telefonoDisplay}</span>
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
