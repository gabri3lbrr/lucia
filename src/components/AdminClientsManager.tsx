"use client";

import { useState } from "react";
import {
  Award,
  Cake,
  Check,
  Edit3,
  Gift,
  HeartHandshake,
  MessageCircle,
  Search,
  Send,
  Sparkles,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { GiftcardSolicitud, Servicio, formatCLP } from "@/lib/data";
import {
  ClientUser,
  CuponAdmin,
  DemoStoreState,
  daysUntilNextBirthday,
  deleteClientPointCoupon,
  deleteCuponAdmin,
  deleteGiftcardSolicitud,
  giftCouponToClient,
  giftGiftcardToClient,
  giftPointsToClient,
  setClientPointsExact,
  updateBirthdayConfig,
  updateClientPointCoupon,
  updateCuponAdmin,
  updateGiftcardAdmin,
} from "@/lib/demo-store";
import { ConfirmDialogState } from "./ConfirmActionModal";

interface AdminClientsManagerProps {
  store: DemoStoreState;
  servicios: Servicio[];
  onUpdate: (next: DemoStoreState) => void;
  onToast: (msg: string) => void;
  onRequestConfirm: (dialog: ConfirmDialogState) => void;
}

type ClientPanelView = "inventario" | "regalar";
type ActionKind = "puntos" | "cupon" | "giftcard";

export function AdminClientsManager({
  store,
  servicios,
  onUpdate,
  onToast,
  onRequestConfirm,
}: AdminClientsManagerProps) {
  const [search, setSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string>(
    store.clientes[0]?.id ?? ""
  );
  const [panelView, setPanelView] = useState<ClientPanelView>("inventario");
  const [actionMode, setActionMode] = useState<ActionKind>("puntos");

  // Edición directa de saldo de puntos (corrección de errores)
  const [editingPoints, setEditingPoints] = useState(false);
  const [exactPointsInput, setExactPointsInput] = useState("");
  const [exactPointsMotivo, setExactPointsMotivo] = useState("Corrección manual de saldo");

  // Edición inline de cupón asignado
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [editCupTipo, setEditCupTipo] = useState<"porcentaje" | "monto_fijo">("porcentaje");
  const [editCupValor, setEditCupValor] = useState("15");

  // Edición inline de Giftcard
  const [editingGcId, setEditingGcId] = useState<string | null>(null);
  const [editGcMonto, setEditGcMonto] = useState("25000");

  // Regalar puntos
  const [giftPts, setGiftPts] = useState("150");
  const [giftPtsMotivo, setGiftPtsMotivo] = useState(
    "Cortesía del estudio por inconveniente / reagendamiento"
  );

  // Regalar cupón personal
  const [cupTipo, setCupTipo] = useState<"porcentaje" | "monto_fijo">("porcentaje");
  const [cupValor, setCupValor] = useState("20");
  const [cupDias, setCupDias] = useState("15");
  const [cupTitulo, setCupTitulo] = useState("Descuento especial de cortesía");
  const [cupDesc, setCupDesc] = useState(
    "Gracias por tu paciencia. Usa este cupón en tu próxima visita."
  );

  // Regalar Giftcard directa
  const [gcServicioId, setGcServicioId] = useState(servicios[0]?.id ?? "srv-1");
  const [gcMensaje, setGcMensaje] = useState(
    "Queremos compensarte y agradecerte tu confianza con esta Giftcard de cortesía en Lumica Beauty."
  );

  // Último regalo enviado (para botón 1 clic de WhatsApp)
  const [lastGiftWa, setLastGiftWa] = useState<{
    clientName: string;
    summary: string;
    waLink: string;
  } | null>(null);

  const filteredClients = store.clientes.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.nombre.toLowerCase().includes(q) ||
      c.correo.toLowerCase().includes(q) ||
      c.telefono.toLowerCase().includes(q)
    );
  });

  const activeClient: ClientUser | null =
    store.clientes.find((c) => c.id === selectedClientId) ?? store.clientes[0] ?? null;

  function buildWaUrl(phone: string, text: string) {
    const clean = phone.replace(/[^0-9]/g, "");
    const finalPhone = clean.startsWith("56") ? clean : `56${clean}`;
    return `https://wa.me/${finalPhone}?text=${encodeURIComponent(text)}`;
  }

  function countClientCitas(client: ClientUser) {
    return store.citas.filter(
      (c) =>
        c.cliente_correo?.toLowerCase() === client.correo.toLowerCase() ||
        c.cliente_nombre.toLowerCase() === client.nombre.toLowerCase()
    ).length;
  }

  function getClientPersonalCoupons(client: ClientUser): CuponAdmin[] {
    const emailLower = client.correo.toLowerCase();
    const nameLower = client.nombre.toLowerCase();
    return store.cuponesAdmin.filter(
      (c) =>
        c.asignadoA !== "todas" &&
        (c.asignadoA.toLowerCase() === emailLower ||
          nameLower.includes(c.asignadoA.toLowerCase()))
    );
  }

  function getClientGiftcards(client: ClientUser): GiftcardSolicitud[] {
    const emailLower = client.correo.toLowerCase();
    const firstWord = client.nombre.split(/\s+/)[0]?.toLowerCase() ?? "";
    return store.giftcards.filter(
      (g) =>
        g.para_correo?.toLowerCase() === emailLower ||
        g.comprador_correo.toLowerCase() === emailLower ||
        g.canjeada_por?.toLowerCase() === emailLower ||
        (firstWord && g.para_nombre.toLowerCase().includes(firstWord))
    );
  }

  function getClientPointCoupons(client: ClientUser) {
    const isDemo =
      client.esCuentaDemo ||
      client.correo.toLowerCase() === store.clientProfile.correo.toLowerCase();
    return isDemo ? store.clientProfile.cupones : [];
  }

  function handleSaveExactPoints(e: React.FormEvent) {
    e.preventDefault();
    if (!activeClient) return;
    const targetPts = Math.max(0, Math.round(Number(exactPointsInput) || 0));
    onRequestConfirm({
      title: `¿Corregir puntos de ${activeClient.nombre}?`,
      message: `El saldo cambiará de ${activeClient.puntos} pts a exactamente ${targetPts} pts. ¿Confirmas esta corrección?`,
      variant: "edit",
      confirmLabel: "Sí, guardar saldo",
      onConfirm: () => {
        onUpdate(setClientPointsExact(activeClient.id, targetPts, exactPointsMotivo));
        setEditingPoints(false);
        onToast(`Saldo de ${activeClient.nombre} actualizado a ${targetPts} pts.`);
      },
    });
  }

  function handleSaveCouponEdit(cup: CuponAdmin) {
    const newVal = Math.max(1, Math.round(Number(editCupValor) || cup.valor));
    onRequestConfirm({
      title: `¿Editar cupón ${cup.codigo}?`,
      message: `Se actualizará el descuento a ${
        editCupTipo === "porcentaje" ? `${newVal}%` : formatCLP(newVal)
      }. ¿Confirmas?`,
      variant: "edit",
      confirmLabel: "Sí, guardar cambio",
      onConfirm: () => {
        onUpdate(
          updateCuponAdmin(cup.id, {
            tipo: editCupTipo,
            valor: newVal,
          })
        );
        setEditingCouponId(null);
        onToast(`Cupón ${cup.codigo} actualizado.`);
      },
    });
  }

  function handleSaveGcEdit(gc: GiftcardSolicitud) {
    const newMonto = Math.max(1000, Math.round(Number(editGcMonto) || gc.monto));
    onRequestConfirm({
      title: `¿Editar Giftcard ${gc.codigo}?`,
      message: `Se actualizará el monto de ${formatCLP(gc.monto)} a ${formatCLP(newMonto)}. ¿Confirmas?`,
      variant: "edit",
      confirmLabel: "Sí, guardar monto",
      onConfirm: () => {
        onUpdate(updateGiftcardAdmin(gc.id, { monto: newMonto }));
        setEditingGcId(null);
        onToast(`Giftcard ${gc.codigo} actualizada.`);
      },
    });
  }

  function handleSendPoints(e: React.FormEvent) {
    e.preventDefault();
    if (!activeClient) return;
    const pts = Math.max(10, Number(giftPts) || 100);
    onRequestConfirm({
      title: `¿Regalar ${pts} puntos a ${activeClient.nombre}?`,
      message: `Se sumarán ${pts} puntos directamente a su cuenta (${activeClient.correo}). ¿Confirmas?`,
      variant: "edit",
      confirmLabel: `Sí, regalar ${pts} pts`,
      onConfirm: () => {
        const next = giftPointsToClient(activeClient.id, pts, giftPtsMotivo);
        onUpdate(next);
        onToast(`Se acreditaron +${pts} puntos en la cuenta de ${activeClient.nombre}.`);
        const msg = `¡Hola ${activeClient.nombre.split(" ")[0]}! Te escribimos desde Lumica Beauty. ${
          giftPtsMotivo.trim() ? `${giftPtsMotivo.trim()}. ` : ""
        }Acabamos de acreditar +${pts} puntos de regalo en tu cuenta para que los canjees cuando quieras.`;
        setLastGiftWa({
          clientName: activeClient.nombre,
          summary: `+${pts} puntos acreditados en su cuenta`,
          waLink: buildWaUrl(activeClient.telefono, msg),
        });
      },
    });
  }

  function handleSendCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!activeClient) return;
    const val = Math.max(1, Number(cupValor) || 15);
    const valText = cupTipo === "porcentaje" ? `${val}%` : formatCLP(val);
    onRequestConfirm({
      title: `¿Enviar cupón de ${valText} a ${activeClient.nombre}?`,
      message: `Se creará un cupón personal exclusivo para ${activeClient.correo} por ${cupDias} días (uso único). ¿Confirmas?`,
      variant: "edit",
      confirmLabel: "Sí, asignar cupón",
      onConfirm: () => {
        const { state: next, cupon } = giftCouponToClient(activeClient.id, {
          titulo: cupTitulo,
          descripcion: cupDesc,
          tipo: cupTipo,
          valor: val,
          diasVigencia: Math.max(1, Number(cupDias) || 15),
          maxUsos: 1,
          origen: "cortesia",
        });
        onUpdate(next);
        onToast(`Cupón ${cupon.codigo} asignado a ${activeClient.nombre}.`);
        const msg = `¡Hola ${activeClient.nombre.split(" ")[0]}! Te regalamos un cupón de ${valText} de descuento en Lumica Beauty (${cupTitulo}). Tu código es ${cupon.codigo} y ya está disponible en tu cuenta.`;
        setLastGiftWa({
          clientName: activeClient.nombre,
          summary: `Cupón ${cupon.codigo} (-${valText}) asignado a su cuenta`,
          waLink: buildWaUrl(activeClient.telefono, msg),
        });
      },
    });
  }

  function handleSendGiftcard(e: React.FormEvent) {
    e.preventDefault();
    if (!activeClient) return;
    const srv = servicios.find((s) => s.id === gcServicioId) ?? servicios[0];
    if (!srv) return;
    onRequestConfirm({
      title: `¿Regalar Giftcard a ${activeClient.nombre}?`,
      message: `Se agregará directamente una Giftcard aprobada de "${srv.nombre}" (${formatCLP(
        srv.precio
      )}) a la cuenta de ${activeClient.correo}. ¿Confirmas?`,
      variant: "edit",
      confirmLabel: "Sí, agregar Giftcard",
      onConfirm: () => {
        const res = giftGiftcardToClient(activeClient.id, srv.id, gcMensaje);
        if (!res) return;
        onUpdate(res.state);
        onToast(`Giftcard ${res.giftcard.codigo} agregada a la cuenta de ${activeClient.nombre}.`);
        const msg = `¡Hola ${activeClient.nombre.split(" ")[0]}! Te agregamos una Giftcard de regalo en tu cuenta de Lumica Beauty: ${srv.nombre} (${formatCLP(
          srv.precio
        )}). Código: ${res.giftcard.codigo}. ${gcMensaje}`;
        setLastGiftWa({
          clientName: activeClient.nombre,
          summary: `Giftcard ${res.giftcard.codigo} (${srv.nombre}) agregada a su cuenta`,
          waLink: buildWaUrl(activeClient.telefono, msg),
        });
      },
    });
  }

  function handleQuickBirthdaySend(client: ClientUser) {
    const bc = store.birthdayConfig;
    const valText = bc.tipo === "porcentaje" ? `${bc.valor}%` : formatCLP(bc.valor);
    onRequestConfirm({
      title: `¿Enviar cupón de cumpleaños a ${client.nombre}?`,
      message: `Se generará un cupón personal de -${valText} válido por ${bc.diasVigencia || 15} días (uso único) para ${client.correo}. ¿Confirmas?`,
      variant: "edit",
      confirmLabel: "Sí, enviar regalo",
      onConfirm: () => {
        const { state: next, cupon } = giftCouponToClient(client.id, {
          titulo: `Regalo de Cumpleaños (-${valText})`,
          descripcion: `${bc.mensajeWhatsApp} Válido por ${bc.diasVigencia || 15} días (uso único).`,
          tipo: bc.tipo,
          valor: bc.valor,
          diasVigencia: bc.diasVigencia || 15,
          maxUsos: 1,
          origen: "cumpleanos",
        });
        onUpdate(next);
        onToast(`Cupón de cumpleaños ${cupon.codigo} enviado a ${client.nombre}.`);
        const msg = `¡Hola ${client.nombre.split(" ")[0]}! ${bc.mensajeWhatsApp}\n\nTu cupón de regalo (-${valText}): ${cupon.codigo} (ya aparece en tu cuenta de Lumica Beauty).`;
        setLastGiftWa({
          clientName: client.nombre,
          summary: `Cupón de cumpleaños ${cupon.codigo} (-${valText})`,
          waLink: buildWaUrl(client.telefono, msg),
        });
      },
    });
  }

  const bc = store.birthdayConfig;
  const activePersonalCoupons = activeClient ? getClientPersonalCoupons(activeClient) : [];
  const activePointCoupons = activeClient ? getClientPointCoupons(activeClient) : [];
  const activeGiftcards = activeClient ? getClientGiftcards(activeClient) : [];

  return (
    <div className="space-y-5">
      {/* Banner post-envío con acceso rápido a WhatsApp */}
      {lastGiftWa && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Regalo acreditado en la cuenta de {lastGiftWa.clientName}
            </p>
            <p className="text-sm font-bold text-ink mt-0.5">{lastGiftWa.summary}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={lastGiftWa.waLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 shadow-sm"
            >
              <MessageCircle className="w-4 h-4" /> Avisar por WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setLastGiftWa(null)}
              className="text-xs font-semibold text-ink-muted hover:text-ink px-2"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* ================= 1. DIRECTORIO DE CLIENTAS + INVENTARIO EDITABLE ================= */}
      <div className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
              <HeartHandshake className="w-3.5 h-3.5" /> CLIENTAS, SALDOS & CORRECCIONES
            </p>
            <h2 className="mt-1 font-serif text-xl sm:text-2xl font-bold text-ink">
              Clientas registradas ({store.clientes.length})
            </h2>
            <p className="text-xs text-ink-muted">
              Revisa y edita los puntos, cupones y Giftcards de cada usuaria (ideal si hubo algún
              error) o envíale un regalo directo a su cuenta.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar clienta..."
              className="w-full rounded-xl border border-gray-200 pl-9 pr-3 py-2 text-xs outline-none focus:border-lumica-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Lista de clientas con resumen visible */}
          <div className="lg:col-span-5 space-y-2">
            {filteredClients.map((client) => {
              const selected = activeClient?.id === client.id;
              const daysBday = daysUntilNextBirthday(client.cumpleanos);
              const isNearBday = daysBday !== null && daysBday <= bc.diasAntes;
              const cCouponsCount =
                getClientPersonalCoupons(client).length + getClientPointCoupons(client).length;
              const cGcCount = getClientGiftcards(client).length;

              return (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => {
                    setSelectedClientId(client.id);
                    setEditingPoints(false);
                    setEditingCouponId(null);
                    setEditingGcId(null);
                  }}
                  className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                    selected
                      ? "bg-lumica-50/80 border-lumica-400 ring-1 ring-lumica-300 shadow-xs"
                      : "bg-white border-gray-200/80 hover:border-lumica-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-ink truncate flex items-center gap-1.5">
                        {client.nombre}
                        {client.esCuentaDemo && (
                          <span className="rounded-full bg-lumica-500 text-white text-[9px] font-bold px-2 py-0.5">
                            Mi Cuenta Demo
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-ink-muted truncate">{client.correo}</p>
                      <p className="text-[11px] text-ink-subtle mt-0.5">
                        {countClientCitas(client)} citas · {cCouponsCount} cupones · {cGcCount} GC
                      </p>
                    </div>
                    <span className="rounded-full bg-white border border-lumica-200 text-lumica-600 text-[11px] font-bold px-2.5 py-0.5 shrink-0">
                      {client.puntos} pts
                    </span>
                  </div>
                  {isNearBday && (
                    <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold px-2.5 py-0.5">
                      <Cake className="w-3 h-3" />
                      {daysBday === 0
                        ? "¡Cumpleaños HOY!"
                        : `Cumple en ${daysBday} ${daysBday === 1 ? "día" : "días"}`}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Panel derecho de la clienta seleccionada */}
          {activeClient && (
            <div className="lg:col-span-7 rounded-2xl bg-[#FAFAFC] border border-lumica-200/80 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-lumica-100">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-lumica-500">
                    FICHA DE CLIENTA
                  </p>
                  <h3 className="font-serif text-lg font-bold text-ink">{activeClient.nombre}</h3>
                  <p className="text-xs text-ink-muted">
                    {activeClient.correo} · {activeClient.telefono} · Cumple: {activeClient.cumpleanos}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickBirthdaySend(activeClient)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold px-3 py-2"
                >
                  <Cake className="w-3.5 h-3.5" /> Cupón cumpleaños
                </button>
              </div>

              {/* Switch principal: Ver/Editar su cuenta vs Enviar nuevo regalo */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPanelView("inventario")}
                  className={`rounded-xl py-2.5 px-3 text-xs font-bold transition-all ${
                    panelView === "inventario"
                      ? "bg-ink text-white shadow-xs"
                      : "bg-white border border-gray-200 text-ink-muted hover:border-lumica-300"
                  }`}
                >
                  Ver y editar puntos / cupones / GC
                </button>
                <button
                  type="button"
                  onClick={() => setPanelView("regalar")}
                  className={`rounded-xl py-2.5 px-3 text-xs font-bold transition-all ${
                    panelView === "regalar"
                      ? "bg-lumica-500 text-white shadow-pink"
                      : "bg-white border border-gray-200 text-ink-muted hover:border-lumica-300"
                  }`}
                >
                  + Enviar regalo / cortesía
                </button>
              </div>

              {/* ================= VISTA A: VER Y EDITAR INVENTARIO DE LA CLIENTA ================= */}
              {panelView === "inventario" && (
                <div className="space-y-4">
                  {/* 1. Puntos actuales (editables en caso de error) */}
                  <div className="rounded-xl bg-white border border-gray-200/80 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-lumica-500" />
                        <span className="text-xs font-bold text-ink">Saldo de puntos</span>
                        <span className="rounded-full bg-lumica-50 border border-lumica-200 text-lumica-700 text-xs font-bold px-2.5 py-0.5">
                          {activeClient.puntos} pts
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPoints((v) => !v);
                          setExactPointsInput(String(activeClient.puntos));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-lumica-50 hover:bg-lumica-100 text-lumica-700 text-[11px] font-bold px-2.5 py-1"
                      >
                        <Edit3 className="w-3 h-3" /> {editingPoints ? "Cancelar" : "Editar saldo"}
                      </button>
                    </div>

                    {editingPoints && (
                      <form onSubmit={handleSaveExactPoints} className="pt-2 border-t border-gray-100 space-y-2 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block font-semibold text-ink mb-1">
                              Nuevo saldo exacto (pts)
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={exactPointsInput}
                              onChange={(e) => setExactPointsInput(e.target.value)}
                              className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-bold text-lumica-600"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-ink mb-1">Motivo del ajuste</label>
                            <input
                              type="text"
                              value={exactPointsMotivo}
                              onChange={(e) => setExactPointsMotivo(e.target.value)}
                              className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs"
                            />
                          </div>
                        </div>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-lumica-500 hover:bg-lumica-600 text-white font-bold px-3.5 py-1.5 text-xs"
                        >
                          <Check className="w-3.5 h-3.5" /> Guardar saldo exacto
                        </button>
                      </form>
                    )}
                  </div>

                  {/* 2. Cupones de esta clienta (personales + canjeados con puntos) */}
                  <div className="rounded-xl bg-white border border-gray-200/80 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                        <Tag className="w-4 h-4 text-lumica-500" />
                        Cupones de esta clienta ({activePersonalCoupons.length + activePointCoupons.length})
                      </span>
                    </div>

                    {activePersonalCoupons.length === 0 && activePointCoupons.length === 0 ? (
                      <p className="text-[11px] text-ink-muted">
                        No tiene cupones personales ni de puntos en este momento.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {activePersonalCoupons.map((cup) => {
                          const isEditing = editingCouponId === cup.id;
                          return (
                            <div
                              key={cup.id}
                              className="rounded-xl border border-gray-200/80 bg-[#FAFAFC] p-2.5 text-xs space-y-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <span className="font-mono font-bold text-lumica-700 mr-2">
                                    {cup.codigo}
                                  </span>
                                  <span className="font-bold text-ink">
                                    {cup.tipo === "porcentaje"
                                      ? `-${cup.valor}%`
                                      : `-${formatCLP(cup.valor)}`}
                                  </span>
                                  <p className="text-[11px] text-ink-muted">
                                    {cup.titulo} · Usos: {cup.usos}/{cup.maxUsos ?? 1} ·{" "}
                                    {cup.activo ? "Disponible" : "Oculto"}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCouponId(isEditing ? null : cup.id);
                                      setEditCupTipo(cup.tipo);
                                      setEditCupValor(String(cup.valor));
                                    }}
                                    className="rounded-lg bg-white border border-gray-200 hover:border-lumica-300 px-2 py-1 text-[11px] font-semibold text-ink"
                                  >
                                    {isEditing ? "Cerrar" : "Editar"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdate(updateCuponAdmin(cup.id, { activo: !cup.activo }))
                                    }
                                    className="rounded-lg bg-white border border-gray-200 px-2 py-1 text-[11px] font-semibold text-ink-muted"
                                  >
                                    {cup.activo ? "Ocultar" : "Activar"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onRequestConfirm({
                                        title: `¿Eliminar cupón ${cup.codigo}?`,
                                        message: `Se quitará definitivamente el cupón "${cup.codigo}" de la cuenta de ${activeClient.nombre}. ¿Confirmas?`,
                                        variant: "danger",
                                        confirmLabel: "Sí, eliminar",
                                        onConfirm: () => {
                                          onUpdate(deleteCuponAdmin(cup.id));
                                          onToast(`Cupón ${cup.codigo} eliminado.`);
                                        },
                                      })
                                    }
                                    className="rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 p-1"
                                    aria-label="Eliminar cupón"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {isEditing && (
                                <div className="pt-2 border-t border-gray-200 flex flex-wrap items-center gap-2">
                                  <select
                                    value={editCupTipo}
                                    onChange={(e) =>
                                      setEditCupTipo(e.target.value as "porcentaje" | "monto_fijo")
                                    }
                                    className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs"
                                  >
                                    <option value="porcentaje">%</option>
                                    <option value="monto_fijo">$ CLP</option>
                                  </select>
                                  <input
                                    type="number"
                                    min={1}
                                    value={editCupValor}
                                    onChange={(e) => setEditCupValor(e.target.value)}
                                    className="w-24 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-bold"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleSaveCouponEdit(cup)}
                                    className="rounded-lg bg-lumica-500 text-white font-bold px-3 py-1 text-[11px]"
                                  >
                                    Guardar
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {/* Cupones de puntos del usuario */}
                        {activePointCoupons.map((cp) => (
                          <div
                            key={cp.codigo}
                            className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
                          >
                            <div>
                              <span className="font-mono font-bold text-emerald-800 mr-2">
                                {cp.codigo}
                              </span>
                              <span className="font-bold text-ink">
                                -{formatCLP(cp.descuentoClp)}
                              </span>
                              <p className="text-[11px] text-ink-muted">
                                {cp.titulo} · {cp.usado ? "Ya usado" : "Disponible"} (Puntos)
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdate(updateClientPointCoupon(cp.codigo, { usado: !cp.usado }))
                                }
                                className="rounded-lg bg-white border border-emerald-200 px-2 py-1 text-[11px] font-semibold text-emerald-700"
                              >
                                {cp.usado ? "Reactivar" : "Invalidar"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onRequestConfirm({
                                    title: `¿Eliminar cupón de puntos ${cp.codigo}?`,
                                    message: `Se quitará este cupón de la cuenta de ${activeClient.nombre}. ¿Confirmas?`,
                                    variant: "danger",
                                    confirmLabel: "Sí, eliminar",
                                    onConfirm: () => {
                                      onUpdate(deleteClientPointCoupon(cp.codigo));
                                      onToast(`Cupón ${cp.codigo} eliminado.`);
                                    },
                                  })
                                }
                                className="rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 p-1"
                                aria-label="Eliminar cupón de puntos"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 3. Giftcards de esta clienta (ver, editar monto, activar/invalidar o eliminar) */}
                  <div className="rounded-xl bg-white border border-gray-200/80 p-3.5 space-y-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                      <Gift className="w-4 h-4 text-lumica-500" />
                      Giftcards de esta clienta ({activeGiftcards.length})
                    </span>

                    {activeGiftcards.length === 0 ? (
                      <p className="text-[11px] text-ink-muted">
                        No tiene Giftcards asociadas en este momento.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {activeGiftcards.map((gc) => {
                          const isEditing = editingGcId === gc.id;
                          return (
                            <div
                              key={gc.id}
                              className="rounded-xl border border-lumica-100 bg-lumica-50/40 p-2.5 text-xs space-y-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <span className="font-mono font-bold text-lumica-700 mr-2">
                                    {gc.codigo}
                                  </span>
                                  <span className="font-bold text-ink">
                                    {formatCLP(gc.monto)}
                                  </span>
                                  <span
                                    className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      gc.estado === "canjeada"
                                        ? "bg-rose-100 text-rose-700"
                                        : "bg-emerald-100 text-emerald-700"
                                    }`}
                                  >
                                    {gc.estado === "canjeada" ? "Canjeada / Invalidada" : "Disponible"}
                                  </span>
                                  <p className="text-[11px] text-ink-muted mt-0.5">
                                    {gc.servicio_nombre}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingGcId(isEditing ? null : gc.id);
                                      setEditGcMonto(String(gc.monto));
                                    }}
                                    className="rounded-lg bg-white border border-gray-200 px-2 py-1 text-[11px] font-semibold text-ink"
                                  >
                                    {isEditing ? "Cerrar" : "Editar $"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onRequestConfirm({
                                        title:
                                          gc.estado === "canjeada"
                                            ? `¿Reactivar Giftcard ${gc.codigo}?`
                                            : `¿Invalidar Giftcard ${gc.codigo}?`,
                                        message:
                                          gc.estado === "canjeada"
                                            ? "Volverá a quedar disponible para usar en reserva. ¿Confirmas?"
                                            : "Quedará marcada como canjeada/invalidada y no podrá usarse. ¿Confirmas?",
                                        variant: "edit",
                                        confirmLabel: "Sí, cambiar estado",
                                        onConfirm: () => {
                                          onUpdate(
                                            updateGiftcardAdmin(gc.id, {
                                              estado:
                                                gc.estado === "canjeada" ? "aprobada" : "canjeada",
                                            })
                                          );
                                          onToast(`Estado de Giftcard ${gc.codigo} actualizado.`);
                                        },
                                      })
                                    }
                                    className="rounded-lg bg-white border border-lumica-200 px-2 py-1 text-[11px] font-semibold text-lumica-700"
                                  >
                                    {gc.estado === "canjeada" ? "Reactivar" : "Invalidar"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onRequestConfirm({
                                        title: `¿Eliminar Giftcard ${gc.codigo}?`,
                                        message: `Se eliminará definitivamente esta Giftcard. ¿Confirmas?`,
                                        variant: "danger",
                                        confirmLabel: "Sí, eliminar",
                                        onConfirm: () => {
                                          onUpdate(deleteGiftcardSolicitud(gc.id));
                                          onToast(`Giftcard ${gc.codigo} eliminada.`);
                                        },
                                      })
                                    }
                                    className="rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 p-1"
                                    aria-label="Eliminar Giftcard"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {isEditing && (
                                <div className="pt-2 border-t border-lumica-100 flex items-center gap-2">
                                  <input
                                    type="number"
                                    min={1000}
                                    step={1000}
                                    value={editGcMonto}
                                    onChange={(e) => setEditGcMonto(e.target.value)}
                                    className="w-28 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-bold"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleSaveGcEdit(gc)}
                                    className="rounded-lg bg-lumica-500 text-white font-bold px-3 py-1 text-[11px]"
                                  >
                                    Guardar monto
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingGcId(null)}
                                    className="text-ink-muted p-1"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ================= VISTA B: ENVIAR NUEVO REGALO / CORTESÍA ================= */}
              {panelView === "regalar" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "puntos" as const, label: "Regalar Puntos", icon: Award },
                      { id: "cupon" as const, label: "Enviar Cupón", icon: Tag },
                      { id: "giftcard" as const, label: "Regalar Giftcard", icon: Gift },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const active = actionMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setActionMode(opt.id)}
                          className={`rounded-xl py-2.5 px-2 flex flex-col sm:flex-row items-center justify-center gap-1.5 text-[11px] sm:text-xs font-bold transition-all ${
                            active
                              ? "bg-lumica-500 text-white shadow-pink"
                              : "bg-white border border-gray-200 text-ink-muted hover:border-lumica-300"
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {actionMode === "puntos" && (
                    <form onSubmit={handleSendPoints} className="space-y-3 text-xs">
                      <div>
                        <label className="block font-semibold text-ink mb-1">
                          Cantidad de puntos a acreditar
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {["100", "150", "300", "500"].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setGiftPts(preset)}
                              className={`rounded-lg px-3 py-1 text-xs font-bold border ${
                                giftPts === preset
                                  ? "bg-lumica-500 border-lumica-500 text-white"
                                  : "bg-white border-gray-200 text-ink-muted"
                              }`}
                            >
                              +{preset} pts
                            </button>
                          ))}
                        </div>
                        <input
                          type="number"
                          min={10}
                          step={10}
                          value={giftPts}
                          onChange={(e) => setGiftPts(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-bold text-lumica-600 outline-none focus:border-lumica-400"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-ink mb-1">
                          Motivo (visible en su historial de puntos)
                        </label>
                        <input
                          type="text"
                          value={giftPtsMotivo}
                          onChange={(e) => setGiftPtsMotivo(e.target.value)}
                          placeholder="Ej: Disculpas por atraso / cortesía especial"
                          className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-lumica-400"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold py-3 text-xs sm:text-sm shadow-pink"
                      >
                        <Send className="w-4 h-4" />
                        Acreditar +{giftPts} puntos a {activeClient.nombre.split(" ")[0]}
                      </button>
                    </form>
                  )}

                  {actionMode === "cupon" && (
                    <form onSubmit={handleSendCoupon} className="space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block font-semibold text-ink mb-1">Tipo</label>
                          <select
                            value={cupTipo}
                            onChange={(e) =>
                              setCupTipo(e.target.value as "porcentaje" | "monto_fijo")
                            }
                            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm"
                          >
                            <option value="porcentaje">Porcentaje (%)</option>
                            <option value="monto_fijo">Monto fijo ($ CLP)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold text-ink mb-1">Descuento</label>
                          <input
                            type="number"
                            min={1}
                            value={cupValor}
                            onChange={(e) => setCupValor(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-bold text-lumica-600"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-ink mb-1">Duración (días)</label>
                          <input
                            type="number"
                            min={1}
                            max={90}
                            value={cupDias}
                            onChange={(e) => setCupDias(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-bold text-ink"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block font-semibold text-ink mb-1">Título del cupón</label>
                        <input
                          type="text"
                          value={cupTitulo}
                          onChange={(e) => setCupTitulo(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-ink mb-1">Mensaje para la clienta</label>
                        <input
                          type="text"
                          value={cupDesc}
                          onChange={(e) => setCupDesc(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold py-3 text-xs sm:text-sm shadow-pink"
                      >
                        <Tag className="w-4 h-4" />
                        Enviar cupón directo a su cuenta
                      </button>
                    </form>
                  )}

                  {actionMode === "giftcard" && (
                    <form onSubmit={handleSendGiftcard} className="space-y-3 text-xs">
                      <div>
                        <label className="block font-semibold text-ink mb-1">
                          Servicio incluido en la Giftcard
                        </label>
                        <select
                          value={gcServicioId}
                          onChange={(e) => setGcServicioId(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium"
                        >
                          {servicios.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.nombre} ({formatCLP(s.precio)})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-ink mb-1">
                          Mensaje personal en la Giftcard
                        </label>
                        <textarea
                          rows={3}
                          value={gcMensaje}
                          onChange={(e) => setGcMensaje(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm resize-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white font-bold py-3 text-xs sm:text-sm shadow-pink"
                      >
                        <Gift className="w-4 h-4" />
                        Acreditar Giftcard en cuenta de {activeClient.nombre.split(" ")[0]}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ================= 2. AUTOMATIZACIÓN CUPÓN DE CUMPLEAÑOS (1 SEMANA ANTES) ================= */}
      <div className="rounded-2xl bg-white border border-lumica-200/80 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-lumica-500">
              <Cake className="w-3.5 h-3.5" /> REGALO AUTOMÁTICO DE CUMPLEAÑOS
            </p>
            <h3 className="mt-1 font-serif text-xl font-bold text-ink">
              Cupón automático antes del cumpleaños
            </h3>
            <p className="text-xs text-ink-muted">
              Se activa automáticamente <strong>{bc.diasAntes} días antes</strong> del cumpleaños y
              dura <strong>{bc.diasVigencia ?? 15} días</strong> (uso único).
            </p>
          </div>
          <label className="inline-flex items-center gap-2 rounded-full bg-lumica-50 border border-lumica-200 px-3.5 py-1.5 text-xs font-bold text-lumica-700 cursor-pointer">
            <input
              type="checkbox"
              checked={bc.activo}
              onChange={(e) => {
                onUpdate(updateBirthdayConfig({ activo: e.target.checked }));
                onToast(
                  e.target.checked
                    ? "Regalo automático de cumpleaños activado."
                    : "Regalo automático de cumpleaños pausado."
                );
              }}
              className="accent-lumica-500"
            />
            {bc.activo ? "Automatización activa" : "Pausada"}
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-ink mb-1">Días antes (7 = 1 sem.)</label>
            <input
              type="number"
              min={1}
              max={30}
              value={bc.diasAntes}
              onChange={(e) =>
                onUpdate(updateBirthdayConfig({ diasAntes: Math.max(1, Number(e.target.value) || 7) }))
              }
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-bold text-ink"
            />
          </div>
          <div>
            <label className="block font-semibold text-ink mb-1">Duración cupón (días)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={bc.diasVigencia ?? 15}
              onChange={(e) =>
                onUpdate(
                  updateBirthdayConfig({ diasVigencia: Math.max(1, Number(e.target.value) || 15) })
                )
              }
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-bold text-ink"
            />
          </div>
          <div>
            <label className="block font-semibold text-ink mb-1">Tipo regalo</label>
            <select
              value={bc.tipo}
              onChange={(e) =>
                onUpdate(updateBirthdayConfig({ tipo: e.target.value as "porcentaje" | "monto_fijo" }))
              }
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            >
              <option value="porcentaje">Porcentaje (%)</option>
              <option value="monto_fijo">Monto fijo ($ CLP)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-ink mb-1">Valor</label>
            <input
              type="number"
              min={1}
              value={bc.valor}
              onChange={(e) =>
                onUpdate(updateBirthdayConfig({ valor: Math.max(1, Number(e.target.value) || 15) }))
              }
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-bold text-lumica-600"
            />
          </div>
          <div>
            <label className="block font-semibold text-ink mb-1">Prefijo código</label>
            <input
              type="text"
              value={bc.prefijoCodigo}
              onChange={(e) =>
                onUpdate(updateBirthdayConfig({ prefijoCodigo: e.target.value.toUpperCase() }))
              }
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-mono font-bold uppercase"
            />
          </div>
        </div>

        <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-3.5 space-y-2.5">
          <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Cumpleaños próximos (dentro de los siguientes {bc.diasAntes} días)
          </p>
          <div className="space-y-2">
            {store.clientes
              .filter((c) => {
                const d = daysUntilNextBirthday(c.cumpleanos);
                return d !== null && d <= bc.diasAntes;
              })
              .map((c) => {
                const d = daysUntilNextBirthday(c.cumpleanos);
                return (
                  <div
                    key={c.id}
                    className="rounded-xl bg-white border border-amber-200/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-bold text-ink">{c.nombre}</p>
                      <p className="text-[11px] text-ink-muted">
                        {d === 0
                          ? "¡Hoy es su cumpleaños!"
                          : `Faltan ${d} ${d === 1 ? "día" : "días"}`}{" "}
                        · {c.correo}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickBirthdaySend(c)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-lumica-500 hover:bg-lumica-600 text-white text-[11px] font-bold px-3 py-1.5 shadow-xs"
                    >
                      <Cake className="w-3.5 h-3.5" /> Enviar cupón ahora
                    </button>
                  </div>
                );
              })}
            {store.clientes.every((c) => {
              const d = daysUntilNextBirthday(c.cumpleanos);
              return d === null || d > bc.diasAntes;
            }) && (
              <p className="text-[11px] text-amber-800 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Ninguna clienta cumple dentro de los próximos{" "}
                {bc.diasAntes} días.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
