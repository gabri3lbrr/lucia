import { BloqueoManual, Cita, HorarioAtencion, Servicio } from "./data";

export interface TimeSlot {
  horaInicio: string; // "09:00"
  horaFin: string; // "10:30"
  disponible: boolean;
}

export interface DayAvailability {
  fecha: string; // YYYY-MM-DD
  diaSemana: number;
  etiquetaDia: string; // "lun", "mar", etc.
  numeroDia: number;
  etiquetaMes: string; // "dic."
  esHoy: boolean;
  esPasado: boolean;
  slotsDisponibles: TimeSlot[];
  horasDisponiblesResumen: string;
}

const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES_CORTOS = [
  "ene.",
  "feb.",
  "mar.",
  "abr.",
  "may.",
  "jun.",
  "jul.",
  "ago.",
  "sep.",
  "oct.",
  "nov.",
  "dic.",
];

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Convierte fecha local America/Santiago (UTC-3 verano / UTC-4 invierno) a ISO UTC para BD.
 */
export function localToUtcIso(fechaLocal: string, horaLocal: string): string {
  const [y, mo, d] = fechaLocal.split("-").map(Number);
  const [h, mi] = horaLocal.split(":").map(Number);
  // En Chile (America/Santiago) en verano es UTC-3 -> sumamos 3h para UTC
  const utcDate = new Date(Date.UTC(y, mo - 1, d, h + 3, mi, 0));
  return utcDate.toISOString();
}

export function formatFriendlyDate(isoDate: string): string {
  const d = parseLocalDate(isoDate);
  const dias = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const meses = [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
  ];
  return `${dias[d.getDay()]} ${d.getDate()} de ${meses[d.getMonth()]}`;
}

/**
 * Formato estándar chileno DD/MM/YYYY (ej. 25/12/2026)
 */
export function formatChileanDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/**
 * Motor de bloques horarios (Fase 3):
 * - Consulta horario laboral del día (horarios_atencion)
 * - Descarta citas activas (estado != 'cancelada') y bloqueos manuales
 * - Divide en intervalos de 30 minutos y devuelve SOLO bloques donde cabe completa `duracion_min`
 */
export function getAvailableSlotsForDate(params: {
  fecha: string;
  servicio: Servicio;
  horarios: HorarioAtencion[];
  citas: Cita[];
  bloqueos: BloqueoManual[];
  profesionalId?: string;
  profesionalNombre?: string;
  intervaloMin?: number;
  now?: Date;
}): TimeSlot[] {
  const {
    fecha,
    servicio,
    horarios,
    citas,
    bloqueos,
    profesionalId,
    profesionalNombre,
    intervaloMin = 30,
  } = params;
  const now = params.now ?? new Date();
  const targetDate = parseLocalDate(fecha);
  const todayISO = formatLocalDateISO(now);

  if (fecha < todayISO) return [];

  const diaSemana = targetDate.getDay();
  const horarioDia = horarios.find((h) => h.dia_semana === diaSemana);
  if (!horarioDia || !horarioDia.activo) return [];

  const startMin = timeToMinutes(horarioDia.hora_inicio);
  const endMin = timeToMinutes(horarioDia.hora_fin);
  const duration = servicio.duracion_min;

  const occupiedRanges: Array<{ start: number; end: number }> = [];

  for (const cita of citas) {
    if (cita.fecha_local === fecha && cita.estado !== "cancelada") {
      // Si se eligió un profesional específico, solo chocan las citas de ese mismo profesional
      if (profesionalId || profesionalNombre) {
        const sameById =
          profesionalId && cita.profesional_id && cita.profesional_id === profesionalId;
        const sameByName =
          profesionalNombre &&
          cita.profesional_nombre.toLowerCase() === profesionalNombre.toLowerCase();
        if (!sameById && !sameByName) continue;
      }
      occupiedRanges.push({
        start: timeToMinutes(cita.hora_inicio_local),
        end: timeToMinutes(cita.hora_fin_local),
      });
    }
  }

  for (const bloqueo of bloqueos) {
    if (bloqueo.fecha_local === fecha) {
      // Si el bloqueo pertenece a una ayudante específica, solo bloquea a esa profesional
      if (bloqueo.profesional_id && profesionalId && bloqueo.profesional_id !== profesionalId) {
        continue;
      }
      if (bloqueo.diaCompleto) {
        return [];
      }
      occupiedRanges.push({
        start: timeToMinutes(bloqueo.hora_inicio),
        end: timeToMinutes(bloqueo.hora_fin),
      });
    }
  }

  const nowMinutesToday = now.getHours() * 60 + now.getMinutes() + 30; // margen 30 min anticipación
  const slots: TimeSlot[] = [];

  for (let t = startMin; t + duration <= endMin; t += intervaloMin) {
    if (fecha === todayISO && t < nowMinutesToday) {
      continue;
    }

    const slotEnd = t + duration;
    const overlaps = occupiedRanges.some((r) => t < r.end && slotEnd > r.start);

    if (!overlaps) {
      slots.push({
        horaInicio: minutesToTime(t),
        horaFin: minutesToTime(slotEnd),
        disponible: true,
      });
    }
  }

  return slots;
}

/**
 * Genera la vista semanal (lunes a sábado, 6 días como en la referencia visual)
 */
export function getWeekAvailability(params: {
  weekStart: Date;
  servicio: Servicio;
  horarios: HorarioAtencion[];
  citas: Cita[];
  bloqueos: BloqueoManual[];
  profesionalId?: string;
  profesionalNombre?: string;
  now?: Date;
}): DayAvailability[] {
  const {
    weekStart,
    servicio,
    horarios,
    citas,
    bloqueos,
    profesionalId,
    profesionalNombre,
  } = params;
  const now = params.now ?? new Date();
  const todayISO = formatLocalDateISO(now);
  const days: DayAvailability[] = [];

  for (let i = 0; i < 6; i++) {
    const date = addDays(weekStart, i);
    const iso = formatLocalDateISO(date);
    const slots = getAvailableSlotsForDate({
      fecha: iso,
      servicio,
      horarios,
      citas,
      bloqueos,
      profesionalId,
      profesionalNombre,
      now,
    });

    const approxHours = Math.max(1, Math.round((slots.length * 30) / 60));

    days.push({
      fecha: iso,
      diaSemana: date.getDay(),
      etiquetaDia: DIAS_CORTOS[date.getDay()],
      numeroDia: date.getDate(),
      etiquetaMes: MESES_CORTOS[date.getMonth()],
      esHoy: iso === todayISO,
      esPasado: iso < todayISO,
      slotsDisponibles: slots,
      horasDisponiblesResumen:
        slots.length === 0 ? "No disponible" : `${approxHours} hrs`,
    });
  }

  return days;
}

/**
 * Obtiene el lunes de la semana correspondiente a `date`
 */
export function getMondayOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? 1 : 1 - day; // Si es domingo, avanza al lunes siguiente
  d.setDate(d.getDate() + diff);
  return d;
}

/**
 * Verifica atómicamente si un bloque sigue libre antes de confirmar la cita
 */
export function hasConflict(params: {
  fecha: string;
  horaInicio: string;
  duracionMin: number;
  citas: Cita[];
  bloqueos: BloqueoManual[];
  profesionalId?: string;
  profesionalNombre?: string;
}): boolean {
  const start = timeToMinutes(params.horaInicio);
  const end = start + params.duracionMin;

  const citaClash = params.citas.some((c) => {
    if (c.fecha_local !== params.fecha || c.estado === "cancelada") return false;
    if (params.profesionalId || params.profesionalNombre) {
      const sameById =
        params.profesionalId && c.profesional_id && c.profesional_id === params.profesionalId;
      const sameByName =
        params.profesionalNombre &&
        c.profesional_nombre.toLowerCase() === params.profesionalNombre.toLowerCase();
      if (!sameById && !sameByName) return false;
    }
    const cs = timeToMinutes(c.hora_inicio_local);
    const ce = timeToMinutes(c.hora_fin_local);
    return start < ce && end > cs;
  });

  if (citaClash) return true;

  return params.bloqueos.some((b) => {
    if (b.fecha_local !== params.fecha) return false;
    if (b.profesional_id && params.profesionalId && b.profesional_id !== params.profesionalId) {
      return false;
    }
    if (b.diaCompleto) return true;
    const bs = timeToMinutes(b.hora_inicio);
    const be = timeToMinutes(b.hora_fin);
    return start < be && end > bs;
  });
}

/**
 * Enlace de WhatsApp (Etapa A - costo $0)
 */
export function buildWhatsAppAdminLink(params: {
  telefonoAdmin: string;
  clienteNombre: string;
  servicioNombre: string;
  fecha: string;
  hora: string;
  precio: number;
}): string {
  const msg =
    `¡Hola Lumica Beauty! Acabo de reservar mi hora online:\n\n` +
    `• Clienta: ${params.clienteNombre}\n` +
    `• Servicio: ${params.servicioNombre}\n` +
    `• Fecha: ${formatFriendlyDate(params.fecha)}\n` +
    `• Hora: ${params.hora} hrs\n` +
    `• Valor: $${params.precio.toLocaleString("es-CL")}\n\n` +
    `¡Muchas gracias! ✨`;
  return `https://wa.me/${params.telefonoAdmin}?text=${encodeURIComponent(msg)}`;
}

export function buildWhatsAppReminderLink(cita: Cita, servicioNombre: string): string {
  const cleanPhone = cita.cliente_telefono.replace(/[^0-9]/g, "");
  const phone = cleanPhone.startsWith("56") ? cleanPhone : `56${cleanPhone}`;
  const msg = buildSameDayReminderText(cita, servicioNombre);
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

/**
 * Mensajes exactos del Bot de WhatsApp independiente:
 * 1) Confirmación inmediata a la clienta
 * 2) Recordatorio el mismo día de la cita
 * 3) Aviso inmediato al admin
 */
export function buildClientConfirmationText(cita: Cita, servicioNombre: string): string {
  return (
    `¡Hola ${cita.cliente_nombre}! Tu cita en Lumica Beauty ha sido CONFIRMADA.\n\n` +
    `• Servicio: ${servicioNombre}\n` +
    `• Día: ${formatFriendlyDate(cita.fecha_local)}\n` +
    `• Hora: ${cita.hora_inicio_local} hrs\n` +
    `• Dirección: Miguel Aguirre #373, Ovalle\n\n` +
    `El mismo día te enviaremos un recordatorio por aquí 💕`
  );
}

export function buildSameDayReminderText(cita: Cita, servicioNombre: string): string {
  return (
    `¡Hola ${cita.cliente_nombre}! Recordatorio de hoy en Lumica Beauty:\n\n` +
    `• Hoy ${formatFriendlyDate(cita.fecha_local)} a las ${cita.hora_inicio_local} hrs\n` +
    `• Servicio: ${servicioNombre}\n` +
    `• Dirección: Miguel Aguirre #373, Ovalle\n\n` +
    `¡Te esperamos! Si necesitas reagendar, avísanos por este WhatsApp ✨`
  );
}

export function buildAdminAlertText(cita: Cita, servicioNombre: string): string {
  return (
    `🔔 Nueva reserva en Lumica Beauty:\n` +
    `• Clienta: ${cita.cliente_nombre} (${cita.cliente_telefono})\n` +
    `• Servicio: ${servicioNombre}\n` +
    `• Día: ${formatFriendlyDate(cita.fecha_local)}\n` +
    `• Hora: ${cita.hora_inicio_local} - ${cita.hora_fin_local} hrs\n` +
    `• Valor: $${cita.precio_cobrado.toLocaleString("es-CL")}`
  );
}

export function buildCancellationNoticeText(
  cita: Cita,
  servicioNombre: string,
  motivo?: string
): string {
  return (
    `¡Hola ${cita.cliente_nombre}! Te escribimos desde Lumica Beauty para avisarte que tu cita del ` +
    `${formatFriendlyDate(cita.fecha_local)} a las ${cita.hora_inicio_local} hrs (${servicioNombre}) ha sido cancelada.\n` +
    (motivo ? `\nMotivo: ${motivo}\n` : "") +
    `\nSi deseas reagendar para otro horario, puedes respondernos por aquí o elegir nueva hora en nuestra web 💕`
  );
}

export function buildWhatsAppCancellationLink(
  cita: Cita,
  servicioNombre: string,
  motivo?: string
): string {
  const cleanPhone = cita.cliente_telefono.replace(/[^0-9]/g, "");
  const phone = cleanPhone.startsWith("56") ? cleanPhone : `56${cleanPhone}`;
  const msg = buildCancellationNoticeText(cita, servicioNombre, motivo);
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}
