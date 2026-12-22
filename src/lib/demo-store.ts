"use client";

import {
  BloqueoManual,
  Cita,
  EstadoCita,
  FAQS_LUMICA,
  GiftcardSolicitud,
  HORARIOS_DEFAULT,
  HorarioAtencion,
  NEGOCIO_LUMICA,
  NotificacionLog,
  Profesional,
  SERVICIOS_LUMICA,
  SERVICE_CATEGORIES,
  ServiceCategory,
  Servicio,
  defaultImageForCategory,
  truncateText,
} from "./data";
import {
  addDays,
  formatLocalDateISO,
  hasConflict,
  localToUtcIso,
  minutesToTime,
  timeToMinutes,
} from "./booking-engine";

const STORAGE_KEY = "lumica_beauty_demo_state_v3";

export interface CuponPuntos {
  codigo: string;
  titulo: string;
  descuentoClp: number;
  costoPuntos: number;
  canjeadoEn: string;
  usado: boolean;
}

export interface CuponAdmin {
  id: string;
  codigo: string;
  titulo: string;
  descripcion: string;
  tipo: "porcentaje" | "monto_fijo";
  valor: number; // ej. 10 (%) o 5000 (CLP)
  asignadoA: "todas" | string; // "todas" o correo/nombre de clienta específica
  origen?: "general" | "cumpleanos" | "cortesia";
  activo: boolean;
  usos: number;
  maxUsos?: number; // límite de usos disponibles (ej. 1 personal, 10 campaña limitada)
  diasVigencia?: number; // ej. 15 días
  validoHasta?: string; // YYYY-MM-DD fecha de vencimiento
  creadoEn: string;
}

export interface BirthdayCouponConfig {
  activo: boolean;
  diasAntes: number; // ej. 7 días (1 semana antes del cumpleaños)
  diasVigencia: number; // ej. 15 días de duración
  tipo: "porcentaje" | "monto_fijo";
  valor: number; // ej. 20 (%)
  prefijoCodigo: string; // ej. "CUMPLE"
  mensajeWhatsApp: string;
}

export interface ClientUser {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  cumpleanos: string; // YYYY-MM-DD
  nivel: "Brillo Rosa" | "VIP Lumica";
  puntos: number;
  notasInternas?: string;
  esCuentaDemo?: boolean;
}

export interface MovimientoPuntos {
  id: string;
  concepto: string;
  puntos: number;
  fecha: string;
}

export interface ClientProfile {
  nombre: string;
  correo: string;
  telefono: string;
  cumpleanos: string;
  nivel: "Brillo Rosa" | "VIP Lumica";
  puntos: number;
  recibirRecordatorioMismoDia: boolean;
  recibirOfertasWhatsApp: boolean;
  historialPuntos: MovimientoPuntos[];
  cupones: CuponPuntos[];
}

export interface BotWhatsAppConfig {
  numeroBotIndependiente: string;
  numeroAdminDestino: string;
  confirmarAutomatico: boolean;
  recordatorioMismoDia: boolean;
  horaRecordatorioMismoDia: string;
  avisoAdminAutomatico: boolean;
  modoBot: "gratis_ventana_24h" | "bot_propio_qr" | "cloud_api";
}

export interface GaleriaItem {
  id: string;
  titulo: string;
  categoria: string;
  descripcion: string;
  imagenUrl: string;
  servicioId?: string;
}

export interface FaqItem {
  id: string;
  pregunta: string;
  respuesta: string;
}

export interface SiteContent {
  heroEyebrow: string;
  heroTitulo: string;
  heroDescripcion: string;
  heroImagenUrl?: string;
  equipoEyebrow?: string;
  equipoTitulo?: string;
  direccion: string;
  ciudad: string;
  horario: string;
  telefonoDisplay: string;
  telefonoWhatsapp: string;
  correo: string;
  instagramUrl: string;
  mapaQuery: string;
  mostrarGaleria: boolean;
  mostrarFaqs: boolean;
  galeria: GaleriaItem[];
  faqs: FaqItem[];
}

export interface PremioPuntos {
  id: string;
  titulo: string;
  descuentoClp: number;
  costoPuntos: number;
  badge: string;
  activo: boolean;
}

export interface PuntosConfig {
  activo: boolean;
  puntosPorReservaDefault: number;
  puntosPorCadaMil: number; // usado para cálculo masivo ej. 5 pts cada $1.000
  puntosPorServicio: Record<string, number>; // servicioId -> puntos otorgados para la siguiente visita
}

export interface AdminSecurityState {
  adminEmail: string;
  passwordDemo: string;
  lastPasswordChange: string | null;
  singleSessionOnly: boolean;
  activeSessionId: string | null;
  activeSessionStartedAt: string | null;
  twoFactorEnabled: boolean; // Desactivado por ahora (1 sola autenticación)
}

export interface BancoTransferencia {
  banco: string;
  tipoCuenta: string;
  numeroCuenta: string;
  titular: string;
  rut: string;
  correo: string;
}

export interface DemoStoreState {
  servicios: Servicio[];
  profesionales: Profesional[];
  cuponesAdmin: CuponAdmin[];
  citas: Cita[];
  horarios: HorarioAtencion[];
  bloqueos: BloqueoManual[];
  notificaciones: NotificacionLog[];
  giftcards: GiftcardSolicitud[];
  clientProfile: ClientProfile;
  clientes: ClientUser[];
  birthdayConfig: BirthdayCouponConfig;
  botConfig: BotWhatsAppConfig;
  siteContent: SiteContent;
  puntosConfig: PuntosConfig;
  premiosPuntos: PremioPuntos[];
  adminSecurity: AdminSecurityState;
  bancoTransferencia: BancoTransferencia;
}

function makeSeedCita(
  id: string,
  servicioId: string,
  clienteNombre: string,
  telefono: string,
  dayOffset: number,
  horaInicio: string,
  estado: EstadoCita,
  recordatorioEnviado = false,
  clienteCorreo?: string
): Cita {
  const servicio = SERVICIOS_LUMICA.find((s) => s.id === servicioId) ?? SERVICIOS_LUMICA[4];
  const base = addDays(new Date(), dayOffset);
  const fechaLocal = formatLocalDateISO(base);
  const horaFin = minutesToTime(timeToMinutes(horaInicio) + servicio.duracion_min);

  return {
    id,
    negocio_id: NEGOCIO_LUMICA.id,
    servicio_id: servicio.id,
    profesional_nombre: NEGOCIO_LUMICA.especialista.nombre,
    cliente_nombre: clienteNombre,
    cliente_telefono: telefono,
    cliente_correo: clienteCorreo,
    fecha_local: fechaLocal,
    hora_inicio_local: horaInicio,
    hora_fin_local: horaFin,
    fecha_hora_inicio: localToUtcIso(fechaLocal, horaInicio),
    fecha_hora_fin: localToUtcIso(fechaLocal, horaFin),
    precio_cobrado: servicio.precio,
    estado,
    recordatorio_24h_enviado_at: recordatorioEnviado ? new Date().toISOString() : null,
    creado_en: new Date(Date.now() - 86400000 * 2).toISOString(),
  };
}

export function createInitialSeedState(): DemoStoreState {
  const citas: Cita[] = [
    // Meses anteriores (para reportes mensuales y anuales Excel)
    makeSeedCita("c-051", "srv-6", "Andrea Rivera", "+56 9 7654 3210", -72, "10:00", "completada", true),
    makeSeedCita("c-052", "srv-9", "Catalina Morales", "+56 9 8234 5510", -68, "15:00", "completada", true),
    makeSeedCita("c-053", "srv-15", "Francisca Tapia", "+56 9 7123 9980", -62, "11:30", "completada", true),
    makeSeedCita("c-054", "srv-5", "Sofía Contreras", "+56 9 6520 1189", -55, "16:30", "completada", true),
    makeSeedCita("c-055", "srv-4", "Fernanda Cortés", "+56 9 9104 7721", -45, "10:30", "completada", true),
    makeSeedCita("c-056", "srv-6", "Valentina Rojas", "+56 9 8812 3340", -41, "12:00", "completada", true),
    makeSeedCita("c-057", "srv-11", "Martina & Belén", "+56 9 8341 6678", -38, "16:00", "completada", true),
    makeSeedCita("c-058", "srv-12", "Paula Gallardo", "+56 9 8412 9087", -33, "11:00", "completada", true),
    makeSeedCita("c-059", "srv-3", "Isidora Muñoz", "+56 9 6612 4401", -30, "17:30", "no_show", true),

    // Mes actual (días anteriores)
    makeSeedCita("c-101", "srv-6", "Camila Araya", "+56 9 7421 8890", -12, "10:00", "completada", true, "clienta@lumicabeauty.cl"),
    makeSeedCita("c-102", "srv-9", "Valentina Rojas", "+56 9 8812 3340", -11, "11:00", "completada", true),
    makeSeedCita("c-103", "srv-5", "Sofía Contreras", "+56 9 6520 1189", -10, "15:30", "completada", true),
    makeSeedCita("c-104", "srv-4", "Fernanda Cortés", "+56 9 9104 7721", -9, "17:00", "completada", true),
    makeSeedCita("c-105", "srv-12", "Catalina Morales", "+56 9 8234 5510", -7, "10:30", "completada", true),
    makeSeedCita("c-106", "srv-1", "Javiera Pizarro", "+56 9 7781 0942", -6, "12:30", "no_show", true),
    makeSeedCita("c-107", "srv-3", "Camila Araya", "+56 9 7421 8890", -5, "16:00", "completada", true, "clienta@lumicabeauty.cl"),
    makeSeedCita("c-108", "srv-11", "Martina & Belén", "+56 9 8341 6678", -4, "11:00", "completada", true),
    makeSeedCita("c-109", "srv-15", "Francisca Tapia", "+56 9 7123 9980", -3, "14:00", "completada", true),
    makeSeedCita("c-110", "srv-3", "Isidora Muñoz", "+56 9 6612 4401", -2, "18:00", "cancelada", true),
    makeSeedCita("c-111", "srv-5", "Constanza Vega", "+56 9 8901 2345", -1, "10:00", "completada", true),
    makeSeedCita("c-112", "srv-2", "Daniela Zepeda", "+56 9 9321 5567", -1, "16:30", "completada", true),

    // Citas de HOY (ya atendidas / completadas)
    makeSeedCita("c-201", "srv-6", "Paula Gallardo", "+56 9 8412 9087", 0, "09:30", "completada", true),
    makeSeedCita("c-202", "srv-9", "Bárbara Olivares", "+56 9 7564 3210", 0, "11:30", "completada", true),
    makeSeedCita("c-203", "srv-3", "Rocío Carvajal", "+56 9 9876 1234", 0, "15:30", "completada", true),
    makeSeedCita("c-204", "srv-5", "Josefa Santander", "+56 9 6789 4561", 0, "17:30", "completada", true),

    // Citas de MAÑANA
    makeSeedCita("c-301", "srv-6", "Camila Araya", "+56 9 7421 8890", 1, "10:00", "confirmada", false, "clienta@lumicabeauty.cl"),
    makeSeedCita("c-302", "srv-4", "Tamara Barraza", "+56 9 9234 5678", 1, "12:00", "pendiente", false),
    makeSeedCita("c-303", "srv-10", "Ignacia Flores", "+56 9 7345 6789", 1, "15:00", "confirmada", true),
    makeSeedCita("c-304", "srv-1", "Carla Mondaca", "+56 9 6456 7890", 1, "17:00", "pendiente", false),

    // Próximos días
    makeSeedCita("c-401", "srv-14", "Nicole & Paz", "+56 9 8765 4321", 2, "10:00", "confirmada", false),
    makeSeedCita("c-402", "srv-5", "Andrea Rivera", "+56 9 7654 3210", 2, "12:00", "confirmada", false),
    makeSeedCita("c-403", "srv-13", "Macarena Pastén", "+56 9 9543 2109", 3, "15:00", "pendiente", false),
  ];

  const in15DaysISO = formatLocalDateISO(addDays(new Date(), 15));
  const in10DaysISO = formatLocalDateISO(addDays(new Date(), 10));

  const cuponesAdmin: CuponAdmin[] = [
    {
      id: "cup-1",
      codigo: "LUMICA10",
      titulo: "10% OFF Clientas Registradas",
      descripcion: "Cupón limitado válido en cualquier servicio individual o promoción.",
      tipo: "porcentaje",
      valor: 10,
      asignadoA: "todas",
      origen: "general",
      activo: true,
      usos: 6,
      maxUsos: 15,
      diasVigencia: 15,
      validoHasta: in15DaysISO,
      creadoEn: formatLocalDateISO(new Date()),
    },
    {
      id: "cup-2",
      codigo: "AMIGAS2026",
      titulo: "$5.000 OFF en Combos y Promos",
      descripcion: "Cupos limitados para Lifting + Cejas, Lifting + Manicure o Promo Amigas.",
      tipo: "monto_fijo",
      valor: 5000,
      asignadoA: "todas",
      origen: "general",
      activo: true,
      usos: 4,
      maxUsos: 10,
      diasVigencia: 10,
      validoHasta: in10DaysISO,
      creadoEn: formatLocalDateISO(new Date()),
    },
    {
      id: "cup-3",
      codigo: "CUMPLE-CAMILA",
      titulo: "20% OFF Regalo de Cumpleaños",
      descripcion: "Se activó 1 semana antes de tu cumpleaños. Válido por 15 días (uso único).",
      tipo: "porcentaje",
      valor: 20,
      asignadoA: "clienta@lumicabeauty.cl",
      origen: "cumpleanos",
      activo: true,
      usos: 0,
      maxUsos: 1,
      diasVigencia: 15,
      validoHasta: in15DaysISO,
      creadoEn: formatLocalDateISO(new Date()),
    },
  ];

  const notificaciones: NotificacionLog[] = [
    {
      id: "n-1",
      cita_id: "c-301",
      tipo: "cliente_recordatorio",
      estado_envio: "leido",
      wamid_meta: "bot.wa.CONFIRM_C301",
      creado_en: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
    },
    {
      id: "n-2",
      cita_id: "c-202",
      tipo: "admin_nueva",
      estado_envio: "entregado",
      wamid_meta: "bot.wa.ADMIN_C202",
      creado_en: new Date(Date.now() - 3600 * 1000 * 16).toISOString(),
    },
  ];

  const giftcards: GiftcardSolicitud[] = [
    {
      id: "gc-1",
      codigo: "GC-DEMO-2026",
      servicio_id: "srv-6",
      servicio_nombre: "Lifting de Pestañas Técnica COREANA",
      monto: 30000,
      para_nombre: "Sofía",
      de_nombre: "Camila",
      mensaje: "¡Feliz cumpleaños! Disfruta tu momento Lumica 💕",
      comprador_nombre: "Camila Araya",
      comprador_correo: "clienta@lumicabeauty.cl",
      estado: "aprobada",
      creado_en: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
  ];

  const clientProfile: ClientProfile = {
    nombre: "Camila Araya",
    correo: "clienta@lumicabeauty.cl",
    telefono: "+56 9 7421 8890",
    cumpleanos: "1998-05-14",
    nivel: "Brillo Rosa",
    puntos: 350,
    recibirRecordatorioMismoDia: true,
    recibirOfertasWhatsApp: true,
    historialPuntos: [
      { id: "pt-1", concepto: "Lifting de Pestañas Técnica COREANA", puntos: 150, fecha: "Hace 12 días" },
      { id: "pt-2", concepto: "Laminado de cejas", puntos: 100, fecha: "Hace 5 días" },
      { id: "pt-3", concepto: "Bono bienvenida Club Lumica", puntos: 100, fecha: "Registro inicial" },
    ],
    cupones: [],
  };

  const botConfig: BotWhatsAppConfig = {
    numeroBotIndependiente: "+56 9 0000 0000 (Nuevo Chip Bot)",
    numeroAdminDestino: NEGOCIO_LUMICA.telefonoDisplay,
    confirmarAutomatico: true,
    recordatorioMismoDia: true,
    horaRecordatorioMismoDia: "08:30",
    avisoAdminAutomatico: true,
    modoBot: "gratis_ventana_24h",
  };

  const profesionales: Profesional[] = [
    {
      id: NEGOCIO_LUMICA.especialista.id,
      nombre: NEGOCIO_LUMICA.especialista.nombre,
      nombreCorto: NEGOCIO_LUMICA.especialista.nombreCorto,
      rol: "Fundadora & Especialista Principal",
      experiencia: NEGOCIO_LUMICA.especialista.experiencia,
      especialidades: NEGOCIO_LUMICA.especialista.especialidades,
      bio: NEGOCIO_LUMICA.especialista.bio,
      correoAcceso: "admin@lumicabeauty.cl",
      fotoUrl: NEGOCIO_LUMICA.especialista.fotoUrl,
      activo: true,
    },
  ];

  const siteContent: SiteContent = {
    heroEyebrow: `SALÓN DE BELLEZA · ${NEGOCIO_LUMICA.ciudad.toUpperCase()}`,
    heroTitulo: NEGOCIO_LUMICA.nombreConEmoji,
    heroDescripcion:
      "Estudio de belleza especializado en Lifting de pestañas, diseño y laminado de cejas. Además de manicure y esmaltado permanente. Un espacio ideal para potenciar tu belleza con resultados sofisticados y duraderos, totalmente personalizados y donde cada detalle está pensado para brindarte una experiencia delicada, profesional y a tu medida.",
    heroImagenUrl: "/images/hero-salon.jpg",
    equipoEyebrow: "QUIÉN TE ATIENDE",
    equipoTitulo: `El equipo de ${NEGOCIO_LUMICA.nombre}`,
    direccion: NEGOCIO_LUMICA.direccion,
    ciudad: NEGOCIO_LUMICA.ciudad,
    horario: NEGOCIO_LUMICA.horarioResumen,
    telefonoDisplay: NEGOCIO_LUMICA.telefonoDisplay,
    telefonoWhatsapp: NEGOCIO_LUMICA.telefonoAdmin,
    correo: NEGOCIO_LUMICA.correo,
    instagramUrl: NEGOCIO_LUMICA.instagramUrl,
    mapaQuery: "Miguel Aguirre 373, Ovalle, Coquimbo, Chile",
    mostrarGaleria: true,
    mostrarFaqs: true,
    galeria: [
      {
        id: "gal-1",
        titulo: "Lifting de Pestañas Técnica Coreana",
        categoria: "Pestañas",
        descripcion: "Curvatura natural, nutrición con péptidos y mirada luminosa por 6-8 semanas.",
        imagenUrl: "/images/gallery-lashes.jpg",
        servicioId: "srv-6",
      },
      {
        id: "gal-2",
        titulo: "Esmaltado Permanente con Diseño",
        categoria: "Manicure",
        descripcion: "Acabado espejo delicado en tonos pastel y nail art minimalista personalizado.",
        imagenUrl: "/images/gallery-nails.jpg",
        servicioId: "srv-4",
      },
      {
        id: "gal-3",
        titulo: "Laminado & Diseño de Cejas",
        categoria: "Cejas",
        descripcion: "Cejas ordenadas, simétricas y con acabado natural adaptado a tu rostro.",
        imagenUrl: "/images/lucia-studio.jpg",
        servicioId: "srv-3",
      },
    ],
    faqs: FAQS_LUMICA.map((f, idx) => ({
      id: `faq-${idx + 1}`,
      pregunta: f.pregunta,
      respuesta: f.respuesta,
    })),
  };

  const puntosPorServicio: Record<string, number> = {};
  for (const s of SERVICIOS_LUMICA) {
    // Por defecto ~4 pts cada $1.000 redondeado a múltiplos de 10 (ej. $25.000 -> 100 pts)
    puntosPorServicio[s.id] = Math.max(20, Math.round((s.precio / 1000) * 4 / 10) * 10);
  }

  const puntosConfig: PuntosConfig = {
    activo: true,
    puntosPorReservaDefault: 50,
    puntosPorCadaMil: 4,
    puntosPorServicio,
  };

  const premiosPuntos: PremioPuntos[] = [
    {
      id: "rw-1",
      titulo: "$3.000 de descuento en cualquier servicio",
      descuentoClp: 3000,
      costoPuntos: 150,
      badge: "Popular",
      activo: true,
    },
    {
      id: "rw-2",
      titulo: "Diseño de cejas GRATIS ($10.000 dcto.)",
      descuentoClp: 10000,
      costoPuntos: 300,
      badge: "Favorito",
      activo: true,
    },
    {
      id: "rw-3",
      titulo: "$15.000 de descuento en Lifting Coreano o Combos",
      descuentoClp: 15000,
      costoPuntos: 500,
      badge: "VIP",
      activo: true,
    },
  ];

  const birthdayConfig: BirthdayCouponConfig = {
    activo: true,
    diasAntes: 7,
    diasVigencia: 15,
    tipo: "porcentaje",
    valor: 20,
    prefijoCodigo: "CUMPLE",
    mensajeWhatsApp:
      "¡Feliz pre-cumpleaños! Queremos celebrarte en Lumica Beauty con un regalo especial válido por 15 días.",
  };

  // Calculamos cumpleaños cercanos para demostrar la automatización de 7 días antes
  const inFiveDays = addDays(new Date(), 5);
  const inSevenDays = addDays(new Date(), 7);
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const bdaySofia = `1996-${pad2(inFiveDays.getMonth() + 1)}-${pad2(inFiveDays.getDate())}`;
  const bdayVale = `1994-${pad2(inSevenDays.getMonth() + 1)}-${pad2(inSevenDays.getDate())}`;

  const clientes: ClientUser[] = [
    {
      id: "usr-camila",
      nombre: clientProfile.nombre,
      correo: clientProfile.correo,
      telefono: clientProfile.telefono,
      cumpleanos: clientProfile.cumpleanos,
      nivel: clientProfile.nivel,
      puntos: clientProfile.puntos,
      notasInternas: "Clienta frecuente (cuenta demo activa en /mi-cuenta).",
      esCuentaDemo: true,
    },
    {
      id: "usr-sofia",
      nombre: "Sofía Contreras",
      correo: "sofia.contreras@gmail.com",
      telefono: "+56 9 8234 5678",
      cumpleanos: bdaySofia,
      nivel: "VIP Lumica",
      puntos: 420,
      notasInternas: "Prefiere Lifting Técnica Coreana.",
    },
    {
      id: "usr-valentina",
      nombre: "Valentina Rojas",
      correo: "valentina.rojas@gmail.com",
      telefono: "+56 9 9123 4567",
      cumpleanos: bdayVale,
      nivel: "Brillo Rosa",
      puntos: 180,
      notasInternas: "Agenda combos de pestañas + esmaltado.",
    },
    {
      id: "usr-ignacia",
      nombre: "Ignacia Flores",
      correo: "ignacia.flores@gmail.com",
      telefono: "+56 9 7345 6789",
      cumpleanos: "1998-03-19",
      nivel: "Brillo Rosa",
      puntos: 260,
      notasInternas: "Le encantan los diseños minimalistas.",
    },
  ];

  const adminSecurity: AdminSecurityState = {
    adminEmail: "admin@lumicabeauty.cl",
    passwordDemo: "lumica2026",
    lastPasswordChange: null,
    singleSessionOnly: true,
    activeSessionId: null,
    activeSessionStartedAt: null,
    twoFactorEnabled: false,
  };

  const bancoTransferencia: BancoTransferencia = {
    banco: NEGOCIO_LUMICA.bancoDemo.banco,
    tipoCuenta: NEGOCIO_LUMICA.bancoDemo.tipoCuenta,
    numeroCuenta: NEGOCIO_LUMICA.bancoDemo.numeroCuenta,
    titular: NEGOCIO_LUMICA.bancoDemo.titular,
    rut: NEGOCIO_LUMICA.bancoDemo.rut,
    correo: NEGOCIO_LUMICA.bancoDemo.correo,
  };

  return {
    servicios: SERVICIOS_LUMICA,
    profesionales,
    cuponesAdmin,
    citas,
    horarios: HORARIOS_DEFAULT,
    bloqueos: [],
    notificaciones,
    giftcards,
    clientProfile,
    clientes,
    birthdayConfig,
    botConfig,
    siteContent,
    puntosConfig,
    premiosPuntos,
    adminSecurity,
    bancoTransferencia,
  };
}

function inferCategoryFromService(s: Servicio): ServiceCategory {
  if (SERVICE_CATEGORIES.includes(s.categoria)) {
    return s.categoria;
  }
  const seedMatch = SERVICIOS_LUMICA.find((base) => base.id === s.id);
  if (seedMatch) return seedMatch.categoria;
  const low = s.nombre.toLowerCase();
  if (low.includes("+")) return "Combos";
  if (low.includes("ceja")) return "Cejas";
  if (low.includes("uña") || low.includes("una") || low.includes("esmaltado") || low.includes("manicure")) {
    return "Uñas";
  }
  return "Pestañas";
}

function migrateServicios(list: Servicio[]): Servicio[] {
  return list.map((s) => {
    const nextCat = inferCategoryFromService(s);
    const seedMatch = SERVICIOS_LUMICA.find((base) => base.id === s.id);
    const needsPhotoUpgrade = !s.imagen_url || s.imagen_url === "/images/lucia-studio.jpg";
    const nextImg = needsPhotoUpgrade
      ? seedMatch?.imagen_url ?? defaultImageForCategory(nextCat)
      : s.imagen_url;
    return {
      ...s,
      categoria: nextCat,
      imagen_url: nextImg,
    };
  });
}

function migrateCupones(list: CuponAdmin[]): CuponAdmin[] {
  const defaultUntil = formatLocalDateISO(addDays(new Date(), 15));
  return list.map((c) => ({
    ...c,
    diasVigencia: c.diasVigencia ?? 15,
    validoHasta: c.validoHasta ?? defaultUntil,
    maxUsos: c.maxUsos ?? (c.asignadoA === "todas" ? 15 : 1),
  }));
}

export function loadDemoState(): DemoStoreState {
  if (typeof window === "undefined") {
    return createInitialSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
    const seed = createInitialSeedState();
    const rawHeroTitle = parsed.siteContent?.heroTitulo ?? seed.siteContent.heroTitulo;
    const cleanHeroTitle = rawHeroTitle.replace(/\s*🎀/g, "").trim() || seed.siteContent.heroTitulo;

    return {
      ...seed,
      ...parsed,
      servicios:
        parsed.servicios && parsed.servicios.length > 0
          ? migrateServicios(parsed.servicios)
          : seed.servicios,
      profesionales:
        parsed.profesionales && parsed.profesionales.length > 0
          ? parsed.profesionales.map((p) =>
              p.id === NEGOCIO_LUMICA.especialista.id &&
              (!p.fotoUrl || p.fotoUrl === "/images/lucia-studio.jpg")
                ? { ...p, fotoUrl: NEGOCIO_LUMICA.especialista.fotoUrl }
                : p
            )
          : seed.profesionales,
      cuponesAdmin: parsed.cuponesAdmin
        ? migrateCupones(parsed.cuponesAdmin)
        : seed.cuponesAdmin,
      clientProfile: { ...seed.clientProfile, ...(parsed.clientProfile ?? {}) },
      clientes:
        parsed.clientes && parsed.clientes.length > 0 ? parsed.clientes : seed.clientes,
      birthdayConfig: { ...seed.birthdayConfig, ...(parsed.birthdayConfig ?? {}) },
      botConfig: { ...seed.botConfig, ...(parsed.botConfig ?? {}) },
      siteContent: {
        ...seed.siteContent,
        ...(parsed.siteContent ?? {}),
        heroTitulo: cleanHeroTitle,
        galeria: parsed.siteContent?.galeria ?? seed.siteContent.galeria,
        faqs: parsed.siteContent?.faqs ?? seed.siteContent.faqs,
      },
      puntosConfig: {
        ...seed.puntosConfig,
        ...(parsed.puntosConfig ?? {}),
        puntosPorServicio: {
          ...seed.puntosConfig.puntosPorServicio,
          ...(parsed.puntosConfig?.puntosPorServicio ?? {}),
        },
      },
      premiosPuntos: parsed.premiosPuntos ?? seed.premiosPuntos,
      adminSecurity: { ...seed.adminSecurity, ...(parsed.adminSecurity ?? {}) },
      bancoTransferencia: {
        ...seed.bancoTransferencia,
        ...(parsed.bancoTransferencia ?? {}),
      },
    };
  } catch {
    return createInitialSeedState();
  }
}

export function saveDemoState(state: DemoStoreState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event("lumica-store-updated"));
  } catch {
    // ignore storage errors
  }
}

export function resetDemoState(): DemoStoreState {
  const seed = createInitialSeedState();
  saveDemoState(seed);
  return seed;
}

// ==================== CRUD PROFESIONALES / TRABAJADORES (ADMIN) ====================
export function addProfesional(input: {
  nombre: string;
  rol: string;
  titulo?: string;
  especialidades: string[];
  correoAcceso?: string;
  passwordAcceso?: string;
  experiencia?: string;
  bio?: string;
  instagramUrl?: string;
  fotoUrl?: string;
  activo?: boolean;
}): DemoStoreState {
  const state = loadDemoState();
  const cleanName = input.nombre.trim();
  const firstWord = cleanName.split(/\s+/)[0]?.toUpperCase() || "EQUIPO";
  const nuevo: Profesional = {
    id: `prof-${Date.now()}`,
    nombre: cleanName,
    nombreCorto: firstWord,
    rol: input.rol.trim() || "Especialista / Ayudante",
    titulo: input.titulo?.trim() || undefined,
    experiencia: input.experiencia?.trim() || "",
    especialidades:
      input.especialidades.length > 0 ? input.especialidades : ["Atención en estudio"],
    bio:
      input.bio?.trim() ||
      `Especialista del equipo Lumica Beauty disponible para agendar citas online.`,
    instagramUrl: input.instagramUrl?.trim() || undefined,
    correoAcceso: input.correoAcceso?.trim() || undefined,
    passwordAcceso: input.passwordAcceso?.trim() || "ayudante123",
    horariosPropios: HORARIOS_DEFAULT.map((h) => ({ ...h })),
    fotoUrl: input.fotoUrl || undefined,
    activo: input.activo ?? true,
  };
  const next: DemoStoreState = {
    ...state,
    profesionales: [...state.profesionales, nuevo],
  };
  saveDemoState(next);
  return next;
}

// ==================== EDITOR DE PORTADA / GALERÍA / FAQS (ADMIN) ====================
export function updateSiteContent(partial: Partial<SiteContent>): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    siteContent: { ...state.siteContent, ...partial },
  };
  saveDemoState(next);
  return next;
}

export function addGaleriaItem(item: Omit<GaleriaItem, "id">): DemoStoreState {
  const state = loadDemoState();
  const nuevo: GaleriaItem = { ...item, id: `gal-${Date.now()}` };
  const next: DemoStoreState = {
    ...state,
    siteContent: {
      ...state.siteContent,
      galeria: [nuevo, ...state.siteContent.galeria],
    },
  };
  saveDemoState(next);
  return next;
}

export function updateGaleriaItem(
  id: string,
  partial: Partial<GaleriaItem>
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    siteContent: {
      ...state.siteContent,
      galeria: state.siteContent.galeria.map((g) => (g.id === id ? { ...g, ...partial } : g)),
    },
  };
  saveDemoState(next);
  return next;
}

export function deleteGaleriaItem(id: string): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    siteContent: {
      ...state.siteContent,
      galeria: state.siteContent.galeria.filter((g) => g.id !== id),
    },
  };
  saveDemoState(next);
  return next;
}

export function addFaqItem(pregunta: string, respuesta: string): DemoStoreState {
  const state = loadDemoState();
  const nueva: FaqItem = {
    id: `faq-${Date.now()}`,
    pregunta: pregunta.trim(),
    respuesta: respuesta.trim(),
  };
  const next: DemoStoreState = {
    ...state,
    siteContent: {
      ...state.siteContent,
      faqs: [...state.siteContent.faqs, nueva],
    },
  };
  saveDemoState(next);
  return next;
}

export function deleteFaqItem(id: string): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    siteContent: {
      ...state.siteContent,
      faqs: state.siteContent.faqs.filter((f) => f.id !== id),
    },
  };
  saveDemoState(next);
  return next;
}

export function updateProfesional(
  id: string,
  partial: Partial<Profesional>
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    profesionales: state.profesionales.map((p) => (p.id === id ? { ...p, ...partial } : p)),
  };
  saveDemoState(next);
  return next;
}

export function deleteProfesional(id: string): DemoStoreState {
  const state = loadDemoState();
  // Mantener al menos 1 profesional activo
  if (state.profesionales.length <= 1) return state;
  const next: DemoStoreState = {
    ...state,
    profesionales: state.profesionales.filter((p) => p.id !== id),
  };
  saveDemoState(next);
  return next;
}

// ==================== CRUD SERVICIOS (ADMIN) ====================
export function addServicio(input: {
  nombre: string;
  categoria: ServiceCategory;
  duracion_min: number;
  precio: number;
  descripcionCorta: string;
  descripcionCompleta?: string;
  incluye?: string[];
  mostrarIncluye?: boolean;
  recomendado?: boolean;
  imagen_url?: string;
}): DemoStoreState {
  const state = loadDemoState();
  const slug = input.nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const fullDesc =
    (input.descripcionCompleta ?? input.descripcionCorta).trim() ||
    "Servicio profesional Lumica Beauty.";
  const cleanIncluye = (input.incluye ?? [
    "Atención personalizada en estudio",
    "Insumos profesionales certificados",
  ])
    .map((item) => item.trim())
    .filter(Boolean);

  const nuevo: Servicio = {
    id: `srv-${Date.now()}`,
    negocio_id: NEGOCIO_LUMICA.id,
    slug: `${slug}-${Date.now().toString().slice(-3)}`,
    nombre: input.nombre.trim(),
    categoria: input.categoria,
    duracion_min: Math.max(15, Math.round(input.duracion_min)),
    precio: Math.max(0, Math.round(input.precio)),
    descripcionCorta: truncateText(fullDesc, 95),
    descripcionCompleta: fullDesc,
    incluye: cleanIncluye,
    mostrarIncluye: input.mostrarIncluye ?? true,
    recomendado: Boolean(input.recomendado),
    imagen_url: input.imagen_url?.trim() || defaultImageForCategory(input.categoria),
    activo: true,
  };

  const next: DemoStoreState = { ...state, servicios: [nuevo, ...state.servicios] };
  saveDemoState(next);
  return next;
}

export function updateServicio(
  id: string,
  partial: Partial<
    Pick<
      Servicio,
      | "nombre"
      | "categoria"
      | "duracion_min"
      | "precio"
      | "descripcionCorta"
      | "descripcionCompleta"
      | "incluye"
      | "mostrarIncluye"
      | "recomendado"
      | "activo"
      | "imagen_url"
    >
  >
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    servicios: state.servicios.map((s) => {
      if (s.id !== id) return s;
      const merged = { ...s, ...partial };
      if (partial.descripcionCompleta !== undefined) {
        merged.descripcionCorta = truncateText(partial.descripcionCompleta, 95);
      }
      return merged;
    }),
  };
  saveDemoState(next);
  return next;
}

export function deleteServicio(id: string): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    servicios: state.servicios.filter((s) => s.id !== id),
  };
  saveDemoState(next);
  return next;
}

export function adjustAllServicePrices(mode: "monto" | "porcentaje", amount: number): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    servicios: state.servicios.map((s) => {
      const updated =
        mode === "monto"
          ? s.precio + amount
          : Math.round((s.precio * (1 + amount / 100)) / 500) * 500;
      return { ...s, precio: Math.max(1000, updated) };
    }),
  };
  saveDemoState(next);
  return next;
}

// ==================== HELPERS DE VIGENCIA Y LÍMITE DE CUPONES ====================
export function getCouponDaysLeft(c: CuponAdmin): number | null {
  if (!c.validoHasta) return null;
  const todayISO = formatLocalDateISO(new Date());
  const [ty, tm, td] = todayISO.split("-").map(Number);
  const [ey, em, ed] = c.validoHasta.split("-").map(Number);
  const todayDate = new Date(ty, tm - 1, td);
  const endDate = new Date(ey, em - 1, ed);
  return Math.round((endDate.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24));
}

export function isCouponExpired(c: CuponAdmin): boolean {
  const days = getCouponDaysLeft(c);
  return days !== null && days < 0;
}

export function isCouponExhausted(c: CuponAdmin): boolean {
  if (!c.maxUsos || c.maxUsos <= 0) return false;
  return c.usos >= c.maxUsos;
}

export function isCouponAvailable(c: CuponAdmin): boolean {
  return c.activo && !isCouponExpired(c) && !isCouponExhausted(c);
}

// ==================== CRUD CUPONES (ADMIN) ====================
export function addCuponAdmin(input: {
  codigo: string;
  titulo: string;
  descripcion: string;
  tipo: "porcentaje" | "monto_fijo";
  valor: number;
  asignadoA: "todas" | string;
  diasVigencia?: number;
  maxUsos?: number;
  origen?: "general" | "cumpleanos" | "cortesia";
}): DemoStoreState {
  const state = loadDemoState();
  const dias = Math.max(1, Math.round(input.diasVigencia ?? 15));
  const validoHasta = formatLocalDateISO(addDays(new Date(), dias));
  const defaultMax = input.asignadoA === "todas" ? 10 : 1;
  const maxUsos = Math.max(1, Math.round(input.maxUsos ?? defaultMax));

  const nuevo: CuponAdmin = {
    id: `cup-${Date.now()}`,
    codigo: input.codigo.trim().toUpperCase().replace(/\s+/g, ""),
    titulo: input.titulo.trim(),
    descripcion:
      input.descripcion.trim() ||
      `Cupón limitado válido por ${dias} días (máx. ${maxUsos} ${maxUsos === 1 ? "uso" : "usos"}).`,
    tipo: input.tipo,
    valor: Math.max(1, Math.round(input.valor)),
    asignadoA: input.asignadoA.trim() || "todas",
    origen: input.origen ?? "general",
    activo: true,
    usos: 0,
    maxUsos,
    diasVigencia: dias,
    validoHasta,
    creadoEn: formatLocalDateISO(new Date()),
  };
  const next: DemoStoreState = { ...state, cuponesAdmin: [nuevo, ...state.cuponesAdmin] };
  saveDemoState(next);
  return next;
}

export function updateCuponAdmin(
  id: string,
  partial: Partial<CuponAdmin>
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    cuponesAdmin: state.cuponesAdmin.map((c) => (c.id === id ? { ...c, ...partial } : c)),
  };
  saveDemoState(next);
  return next;
}

export function deleteCuponAdmin(id: string): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    cuponesAdmin: state.cuponesAdmin.filter((c) => c.id !== id),
  };
  saveDemoState(next);
  return next;
}

/**
 * Evalúa cualquier código promocional (Admin con vigencia/cupos, Puntos o Giftcard de 1 uso)
 */
export function evaluatePromoCode(
  state: DemoStoreState,
  rawCode: string,
  basePrice: number
): { valid: true; discount: number; label: string; code: string } | { valid: false; error: string } {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { valid: false, error: "Ingresa un código." };

  // 1. Cupones creados en /admin (respeta activo, vencimiento y límite de usos)
  const adminCup = state.cuponesAdmin.find((c) => c.codigo.toUpperCase() === code);
  if (adminCup) {
    if (!adminCup.activo) {
      return { valid: false, error: "Este cupón ya no está disponible." };
    }
    if (isCouponExpired(adminCup)) {
      return {
        valid: false,
        error: `Este cupón venció el ${adminCup.validoHasta}.`,
      };
    }
    if (isCouponExhausted(adminCup)) {
      return {
        valid: false,
        error: "Este cupón ya alcanzó su límite máximo de usos disponibles.",
      };
    }
    const discount =
      adminCup.tipo === "porcentaje"
        ? Math.round(basePrice * (adminCup.valor / 100))
        : Math.min(adminCup.valor, basePrice);
    return {
      valid: true,
      code,
      discount,
      label:
        adminCup.tipo === "porcentaje"
          ? `${adminCup.titulo} (-${adminCup.valor}%)`
          : `${adminCup.titulo} (-$${discount.toLocaleString("es-CL")})`,
    };
  }

  // 2. Cupones canjeados por puntos
  const cuponPuntos = state.clientProfile.cupones.find((c) => c.codigo.toUpperCase() === code);
  if (cuponPuntos) {
    if (cuponPuntos.usado) {
      return { valid: false, error: "Este cupón de puntos ya fue utilizado." };
    }
    const discount = Math.min(cuponPuntos.descuentoClp, basePrice);
    return {
      valid: true,
      code,
      discount,
      label: `Premio de puntos (${cuponPuntos.titulo})`,
    };
  }

  // 3. Giftcards (estrictamente de 1 solo uso: si fue canjeada queda invalidada)
  const matchingGc = state.giftcards.find((g) => g.codigo.toUpperCase() === code);
  if (matchingGc) {
    if (matchingGc.estado === "canjeada") {
      return {
        valid: false,
        error: "Esta Giftcard ya fue canjeada y quedó invalidada para otras ocasiones.",
      };
    }
    const discount = Math.min(matchingGc.monto, basePrice);
    return {
      valid: true,
      code,
      discount,
      label: `Giftcard ${code} (${matchingGc.servicio_nombre})`,
    };
  }

  return {
    valid: false,
    error: "Código no válido, agotado o vencido. Revisa tus cupones disponibles en Mi Cuenta.",
  };
}

// ==================== RESERVAS Y CANCELACIÓN CON WHATSAPP ====================
export function createAtomicBooking(input: {
  servicioId: string;
  profesionalId?: string;
  profesionalNombre?: string;
  fecha: string;
  horaInicio: string;
  clienteNombre: string;
  clienteTelefono: string;
  clienteCorreo?: string;
  notas?: string;
  codigoPromo?: string;
}): { ok: true; cita: Cita } | { ok: false; error: string } {
  const state = loadDemoState();
  const servicio = state.servicios.find((s) => s.id === input.servicioId);
  if (!servicio) {
    return { ok: false, error: "Servicio no encontrado." };
  }

  const chosenProf =
    state.profesionales.find((p) => p.id === input.profesionalId) ??
    state.profesionales.find(
      (p) => p.nombre.toLowerCase() === input.profesionalNombre?.toLowerCase()
    ) ??
    state.profesionales[0];

  const conflict = hasConflict({
    fecha: input.fecha,
    horaInicio: input.horaInicio,
    duracionMin: servicio.duracion_min,
    citas: state.citas,
    bloqueos: state.bloqueos,
    profesionalId: chosenProf?.id,
    profesionalNombre: chosenProf?.nombre,
  });

  if (conflict) {
    return {
      ok: false,
      error:
        "Lo sentimos, este bloque horario acaba de ser reservado con esta profesional. Por favor selecciona otra hora o prueba con otra especialista.",
    };
  }

  let precioFinal = servicio.precio;
  const promoUpper = input.codigoPromo?.trim().toUpperCase();
  let updatedCuponesPuntos = state.clientProfile.cupones;
  let updatedCuponesAdmin = state.cuponesAdmin;
  let updatedGiftcards = state.giftcards;

  if (promoUpper) {
    const evalRes = evaluatePromoCode(state, promoUpper, servicio.precio);
    if (evalRes.valid) {
      precioFinal = Math.max(0, servicio.precio - evalRes.discount);
      updatedCuponesAdmin = state.cuponesAdmin.map((c) =>
        c.codigo.toUpperCase() === promoUpper ? { ...c, usos: c.usos + 1 } : c
      );
      updatedCuponesPuntos = state.clientProfile.cupones.map((c) =>
        c.codigo.toUpperCase() === promoUpper ? { ...c, usado: true } : c
      );
      updatedGiftcards = state.giftcards.map((g) =>
        g.codigo.toUpperCase() === promoUpper
          ? {
              ...g,
              estado: "canjeada" as const,
              canjeada_en: new Date().toISOString(),
              canjeada_por: input.clienteCorreo?.trim() || input.clienteNombre.trim(),
            }
          : g
      );
    }
  }

  const horaFin = minutesToTime(timeToMinutes(input.horaInicio) + servicio.duracion_min);
  const newCita: Cita = {
    id: `c-${Date.now()}`,
    negocio_id: NEGOCIO_LUMICA.id,
    servicio_id: servicio.id,
    profesional_id: chosenProf?.id ?? NEGOCIO_LUMICA.especialista.id,
    profesional_nombre: chosenProf?.nombre ?? NEGOCIO_LUMICA.especialista.nombre,
    cliente_nombre: input.clienteNombre.trim(),
    cliente_telefono: input.clienteTelefono.trim(),
    cliente_correo: input.clienteCorreo?.trim() || undefined,
    notas: input.notas?.trim() || undefined,
    fecha_local: input.fecha,
    hora_inicio_local: input.horaInicio,
    hora_fin_local: horaFin,
    fecha_hora_inicio: localToUtcIso(input.fecha, input.horaInicio),
    fecha_hora_fin: localToUtcIso(input.fecha, horaFin),
    precio_cobrado: precioFinal,
    codigo_promo: promoUpper || undefined,
    estado: state.botConfig.confirmarAutomatico ? "confirmada" : "pendiente",
    recordatorio_24h_enviado_at: null,
    creado_en: new Date().toISOString(),
  };

  const nowIso = new Date().toISOString();
  const notifAdmin: NotificacionLog = {
    id: `n-adm-${Date.now()}`,
    cita_id: newCita.id,
    tipo: "admin_nueva",
    estado_envio: "enviado",
    wamid_meta: `bot.wa.ADMIN_${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    creado_en: nowIso,
  };
  const notifCliente: NotificacionLog = {
    id: `n-cli-${Date.now() + 1}`,
    cita_id: newCita.id,
    tipo: "webhook_confirmacion",
    estado_envio: "enviado",
    wamid_meta: `bot.wa.CONFIRM_${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    creado_en: nowIso,
  };

  const isDemoClient =
    input.clienteCorreo?.toLowerCase() === state.clientProfile.correo.toLowerCase() ||
    input.clienteNombre.toLowerCase().includes(state.clientProfile.nombre.split(" ")[0].toLowerCase());

  const puntosGanados = state.puntosConfig.activo
    ? state.puntosConfig.puntosPorServicio[servicio.id] ??
      state.puntosConfig.puntosPorReservaDefault
    : 0;

  const nextProfile: ClientProfile =
    isDemoClient && puntosGanados > 0
      ? {
          ...state.clientProfile,
          puntos: state.clientProfile.puntos + puntosGanados,
          cupones: updatedCuponesPuntos,
          historialPuntos: [
            {
              id: `pt-${Date.now()}`,
              concepto: `Reserva: ${servicio.nombre}`,
              puntos: puntosGanados,
              fecha: "Recién",
            },
            ...state.clientProfile.historialPuntos,
          ],
        }
      : { ...state.clientProfile, cupones: updatedCuponesPuntos };

  saveDemoState({
    ...state,
    cuponesAdmin: updatedCuponesAdmin,
    giftcards: updatedGiftcards,
    citas: [newCita, ...state.citas],
    notificaciones: [notifCliente, notifAdmin, ...state.notificaciones],
    clientProfile: nextProfile,
  });

  return { ok: true, cita: newCita };
}

export function updateCitaStatus(citaId: string, estado: EstadoCita): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    citas: state.citas.map((c) => (c.id === citaId ? { ...c, estado } : c)),
  };
  saveDemoState(next);
  return next;
}

/**
 * Archiva citas completadas de la lista de Agenda (mantiene Estadísticas y Excel 100% intactos)
 */
export function archiveCompletedCitas(): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    citas: state.citas.map((c) =>
      c.estado === "completada" ? { ...c, archivada_agenda: true } : c
    ),
  };
  saveDemoState(next);
  return next;
}

/**
 * Elimina definitivamente citas 'cancelada' o 'no_show' (nunca toca 'pendiente' ni 'confirmada')
 */
export function purgeCitasByEstado(estado: "cancelada" | "no_show"): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    citas: state.citas.filter((c) => c.estado !== estado),
  };
  saveDemoState(next);
  return next;
}

/**
 * Acción individual segura en historial:
 * - Si es 'completada' -> la archiva (no borra tus ventas en Estadísticas/Excel)
 * - Si es 'cancelada' o 'no_show' -> la elimina definitivamente
 * - Nunca elimina 'pendiente' ni 'confirmada'
 */
export function cleanSingleHistoryCita(citaId: string): DemoStoreState {
  const state = loadDemoState();
  const target = state.citas.find((c) => c.id === citaId);
  if (!target || target.estado === "pendiente" || target.estado === "confirmada") {
    return state;
  }
  const next: DemoStoreState = {
    ...state,
    citas:
      target.estado === "completada"
        ? state.citas.map((c) => (c.id === citaId ? { ...c, archivada_agenda: true } : c))
        : state.citas.filter((c) => c.id !== citaId),
  };
  saveDemoState(next);
  return next;
}

export function cancelCitaWithNotification(citaId: string, motivo?: string): DemoStoreState {
  const state = loadDemoState();
  const nowIso = new Date().toISOString();
  const next: DemoStoreState = {
    ...state,
    citas: state.citas.map((c) =>
      c.id === citaId
        ? {
            ...c,
            estado: "cancelada",
            motivo_cancelacion: motivo?.trim() || "Cancelada por el salón",
          }
        : c
    ),
    notificaciones: [
      {
        id: `n-can-${Date.now()}`,
        cita_id: citaId,
        tipo: "cliente_cancelacion",
        estado_envio: "enviado",
        wamid_meta: `bot.wa.CANCEL_${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        creado_en: nowIso,
      },
      ...state.notificaciones,
    ],
  };
  saveDemoState(next);
  return next;
}

export function markReminderSent(citaId: string): DemoStoreState {
  const state = loadDemoState();
  const nowIso = new Date().toISOString();
  const next: DemoStoreState = {
    ...state,
    citas: state.citas.map((c) =>
      c.id === citaId ? { ...c, recordatorio_24h_enviado_at: nowIso } : c
    ),
    notificaciones: [
      {
        id: `n-${Date.now()}`,
        cita_id: citaId,
        tipo: "cliente_recordatorio",
        estado_envio: "enviado",
        wamid_meta: `bot.wa.HOY_${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        creado_en: nowIso,
      },
      ...state.notificaciones,
    ],
  };
  saveDemoState(next);
  return next;
}

export function redeemPointsReward(reward: {
  titulo: string;
  descuentoClp: number;
  costoPuntos: number;
}): { ok: true; cupon: CuponPuntos; state: DemoStoreState } | { ok: false; error: string } {
  const state = loadDemoState();
  if (state.clientProfile.puntos < reward.costoPuntos) {
    return { ok: false, error: "No tienes puntos suficientes para este premio." };
  }

  const codigo = `PTS-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const cupon: CuponPuntos = {
    codigo,
    titulo: reward.titulo,
    descuentoClp: reward.descuentoClp,
    costoPuntos: reward.costoPuntos,
    canjeadoEn: new Date().toLocaleDateString("es-CL"),
    usado: false,
  };

  const next: DemoStoreState = {
    ...state,
    clientProfile: {
      ...state.clientProfile,
      puntos: state.clientProfile.puntos - reward.costoPuntos,
      cupones: [cupon, ...state.clientProfile.cupones],
      historialPuntos: [
        {
          id: `pt-${Date.now()}`,
          concepto: `Canje: ${reward.titulo}`,
          puntos: -reward.costoPuntos,
          fecha: "Hoy",
        },
        ...state.clientProfile.historialPuntos,
      ],
    },
  };
  saveDemoState(next);
  return { ok: true, cupon, state: next };
}

export function updateClientProfile(partial: Partial<ClientProfile>): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    clientProfile: { ...state.clientProfile, ...partial },
  };
  saveDemoState(next);
  return next;
}

export function updateBotConfig(partial: Partial<BotWhatsAppConfig>): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    botConfig: { ...state.botConfig, ...partial },
  };
  saveDemoState(next);
  return next;
}

export function addGiftcardSolicitud(
  data: Omit<GiftcardSolicitud, "id" | "codigo" | "estado" | "creado_en">,
  aprobadaInmediata = false
): GiftcardSolicitud {
  const state = loadDemoState();
  const code = `GC-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;
  const gc: GiftcardSolicitud = {
    ...data,
    id: `gc-${Date.now()}`,
    codigo: code,
    estado: aprobadaInmediata ? "aprobada" : "pendiente_validacion",
    creado_en: new Date().toISOString(),
  };
  saveDemoState({
    ...state,
    giftcards: [gc, ...state.giftcards],
  });
  return gc;
}

export function updateGiftcardEstado(
  id: string,
  estado: GiftcardSolicitud["estado"]
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    giftcards: state.giftcards.map((g) => (g.id === id ? { ...g, estado } : g)),
  };
  saveDemoState(next);
  return next;
}

export function deleteGiftcardSolicitud(id: string): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    giftcards: state.giftcards.filter((g) => g.id !== id),
  };
  saveDemoState(next);
  return next;
}

// ==================== CRUD PUNTOS Y PREMIOS (ADMIN) ====================
export function updatePuntosConfig(partial: Partial<PuntosConfig>): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    puntosConfig: { ...state.puntosConfig, ...partial },
  };
  saveDemoState(next);
  return next;
}

export function setPuntosParaServicio(servicioId: string, puntos: number): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    puntosConfig: {
      ...state.puntosConfig,
      puntosPorServicio: {
        ...state.puntosConfig.puntosPorServicio,
        [servicioId]: Math.max(0, Math.round(puntos)),
      },
    },
  };
  saveDemoState(next);
  return next;
}

export function recalcularPuntosPorPrecio(puntosPorCadaMil: number): DemoStoreState {
  const state = loadDemoState();
  const map: Record<string, number> = {};
  for (const s of state.servicios) {
    map[s.id] = Math.max(0, Math.round(((s.precio / 1000) * puntosPorCadaMil) / 5) * 5);
  }
  const next: DemoStoreState = {
    ...state,
    puntosConfig: {
      ...state.puntosConfig,
      puntosPorCadaMil,
      puntosPorServicio: map,
    },
  };
  saveDemoState(next);
  return next;
}

export function addPremioPuntos(input: {
  titulo: string;
  descuentoClp: number;
  costoPuntos: number;
  badge: string;
}): DemoStoreState {
  const state = loadDemoState();
  const nuevo: PremioPuntos = {
    id: `rw-${Date.now()}`,
    titulo: input.titulo.trim(),
    descuentoClp: Math.max(500, Math.round(input.descuentoClp)),
    costoPuntos: Math.max(10, Math.round(input.costoPuntos)),
    badge: input.badge.trim() || "Premio",
    activo: true,
  };
  const next: DemoStoreState = {
    ...state,
    premiosPuntos: [nuevo, ...state.premiosPuntos],
  };
  saveDemoState(next);
  return next;
}

export function updatePremioPuntos(
  id: string,
  partial: Partial<PremioPuntos>
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    premiosPuntos: state.premiosPuntos.map((r) => (r.id === id ? { ...r, ...partial } : r)),
  };
  saveDemoState(next);
  return next;
}

export function deletePremioPuntos(id: string): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    premiosPuntos: state.premiosPuntos.filter((r) => r.id !== id),
  };
  saveDemoState(next);
  return next;
}


// ==================== CUMPLEAÑOS AUTOMÁTICO & GESTIÓN DE CLIENTAS (ADMIN) ====================
export function daysUntilNextBirthday(cumpleanosISO: string): number | null {
  if (!cumpleanosISO || !cumpleanosISO.includes("-")) return null;
  const parts = cumpleanosISO.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [, month, day] = parts;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), month - 1, day);
  if (next < today) {
    next = new Date(now.getFullYear() + 1, month - 1, day);
  }
  const diffMs = next.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function updateBirthdayConfig(
  partial: Partial<BirthdayCouponConfig>
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    birthdayConfig: { ...state.birthdayConfig, ...partial },
  };
  saveDemoState(next);
  return next;
}

export function giftPointsToClient(
  clientId: string,
  puntos: number,
  motivo: string
): DemoStoreState {
  const state = loadDemoState();
  const amount = Math.max(10, Math.round(puntos));
  const target = state.clientes.find((c) => c.id === clientId);
  if (!target) return state;

  const isActivePortalUser =
    target.esCuentaDemo ||
    target.correo.toLowerCase() === state.clientProfile.correo.toLowerCase();

  const nextClientes = state.clientes.map((c) =>
    c.id === clientId ? { ...c, puntos: c.puntos + amount } : c
  );

  const nextProfile: ClientProfile = isActivePortalUser
    ? {
        ...state.clientProfile,
        puntos: state.clientProfile.puntos + amount,
        historialPuntos: [
          {
            id: `pt-gift-${Date.now()}`,
            concepto: motivo.trim() || "Regalo de cortesía del estudio",
            puntos: amount,
            fecha: "Recién",
          },
          ...state.clientProfile.historialPuntos,
        ],
      }
    : state.clientProfile;

  const next: DemoStoreState = {
    ...state,
    clientes: nextClientes,
    clientProfile: nextProfile,
  };
  saveDemoState(next);
  return next;
}

export function giftCouponToClient(
  clientId: string,
  input: {
    codigo?: string;
    titulo: string;
    descripcion: string;
    tipo: "porcentaje" | "monto_fijo";
    valor: number;
    diasVigencia?: number;
    maxUsos?: number;
    origen?: "general" | "cumpleanos" | "cortesia";
  }
): { state: DemoStoreState; cupon: CuponAdmin } {
  const state = loadDemoState();
  const target = state.clientes.find((c) => c.id === clientId);
  const firstWord = (target?.nombre.split(/\s+/)[0] || "VIP")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase()
    .slice(0, 6);
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  const codigo = (
    input.codigo?.trim() || `${input.origen === "cumpleanos" ? state.birthdayConfig.prefijoCodigo : "REGALO"}-${firstWord}-${suffix}`
  )
    .toUpperCase()
    .replace(/\s+/g, "");

  const dias = Math.max(
    1,
    Math.round(
      input.diasVigencia ??
        (input.origen === "cumpleanos" ? state.birthdayConfig.diasVigencia || 15 : 15)
    )
  );
  const validoHasta = formatLocalDateISO(addDays(new Date(), dias));

  const cupon: CuponAdmin = {
    id: `cup-${Date.now()}`,
    codigo,
    titulo: input.titulo.trim() || "Cupón especial Lumica Beauty",
    descripcion:
      input.descripcion.trim() ||
      `Regalo exclusivo asignado a tu cuenta. Válido por ${dias} días.`,
    tipo: input.tipo,
    valor: Math.max(1, Math.round(input.valor)),
    asignadoA: target?.correo || "todas",
    origen: input.origen ?? "cortesia",
    activo: true,
    usos: 0,
    maxUsos: Math.max(1, Math.round(input.maxUsos ?? 1)),
    diasVigencia: dias,
    validoHasta,
    creadoEn: formatLocalDateISO(new Date()),
  };

  const next: DemoStoreState = {
    ...state,
    cuponesAdmin: [cupon, ...state.cuponesAdmin],
  };
  saveDemoState(next);
  return { state: next, cupon };
}

export function giftGiftcardToClient(
  clientId: string,
  servicioId: string,
  mensaje: string
): { state: DemoStoreState; giftcard: GiftcardSolicitud } | null {
  const state = loadDemoState();
  const target = state.clientes.find((c) => c.id === clientId);
  const srv = state.servicios.find((s) => s.id === servicioId) ?? state.servicios[0];
  if (!target || !srv) return null;

  const part1 = Math.random().toString(36).slice(2, 6).toUpperCase();
  const part2 = Math.random().toString(36).slice(2, 6).toUpperCase();
  const giftcard: GiftcardSolicitud = {
    id: `gc-adm-${Date.now()}`,
    codigo: `GC-${part1}-${part2}`,
    servicio_id: srv.id,
    servicio_nombre: srv.nombre,
    monto: srv.precio,
    para_nombre: target.nombre,
    para_correo: target.correo,
    de_nombre: "Lumica Beauty (Cortesía del estudio)",
    mensaje:
      mensaje.trim() ||
      "Te regalamos esta experiencia en Lumica Beauty con mucho cariño. ¡Te esperamos!",
    comprador_nombre: "Administración Lumica Beauty",
    comprador_correo: NEGOCIO_LUMICA.correo,
    comprador_telefono: target.telefono,
    comprobante_nombre: "cortesia-directa-admin",
    estado: "aprobada",
    creado_en: new Date().toISOString(),
  };

  const next: DemoStoreState = {
    ...state,
    giftcards: [giftcard, ...state.giftcards],
  };
  saveDemoState(next);
  return { state: next, giftcard };
}

export function claimCouponCodeForClient(rawCode: string): {
  ok: boolean;
  message: string;
  state: DemoStoreState;
} {
  const state = loadDemoState();
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, message: "Escribe un código de cupón para canjear.", state };
  }

  const foundAdmin = state.cuponesAdmin.find((c) => c.codigo.toUpperCase() === code);
  if (foundAdmin) {
    if (!foundAdmin.activo) {
      return { ok: false, message: "Este cupón no está habilitado como disponible.", state };
    }
    if (isCouponExpired(foundAdmin)) {
      return {
        ok: false,
        message: `Este cupón venció el ${foundAdmin.validoHasta} y ya no se puede usar.`,
        state,
      };
    }
    if (isCouponExhausted(foundAdmin)) {
      return {
        ok: false,
        message: "Este cupón ya alcanzó su límite máximo de usos disponibles.",
        state,
      };
    }
    const emailLower = state.clientProfile.correo.toLowerCase();
    const isForAll = foundAdmin.asignadoA === "todas";
    const isForMe = foundAdmin.asignadoA.toLowerCase() === emailLower;
    if (!isForAll && !isForMe) {
      return {
        ok: false,
        message: "Este cupón está asignado exclusivamente a otra clienta.",
        state,
      };
    }
    return {
      ok: true,
      message: `¡Cupón ${foundAdmin.codigo} disponible en tu cuenta! Úsalo antes de su vencimiento.`,
      state,
    };
  }

  const foundPoints = state.clientProfile.cupones.find((c) => c.codigo.toUpperCase() === code);
  if (foundPoints) {
    if (foundPoints.usado) {
      return { ok: false, message: "Este cupón de puntos ya fue utilizado.", state };
    }
    return {
      ok: true,
      message: `Tu cupón de puntos ${foundPoints.codigo} está activo y listo para usar.`,
      state,
    };
  }

  return {
    ok: false,
    message: `No encontramos un cupón disponible con el código "${code}". Si es una Giftcard, canjéala en "Regalar una Giftcard".`,
    state,
  };
}

/**
 * Canjea una Giftcard de 1 solo uso:
 * - Si ya fue canjeada, la rechaza definitivamente
 * - Si es válida, la marca como "canjeada" con fecha/usuario, la vincula a la cuenta
 *   y queda INVALIDADA para cualquier otra ocasión o intento futuro.
 */
export function redeemGiftcardCode(
  rawCode: string,
  clientEmail?: string
): {
  ok: boolean;
  message: string;
  giftcard?: GiftcardSolicitud;
  state: DemoStoreState;
} {
  const state = loadDemoState();
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, message: "Ingresa el código de la Giftcard (ej. GC-DEMO-2026).", state };
  }

  const target = state.giftcards.find((g) => g.codigo.toUpperCase() === code);
  if (!target) {
    return {
      ok: false,
      message: `No encontramos una Giftcard con el código "${code}". Verifica que esté bien escrito.`,
      state,
    };
  }

  if (target.estado === "canjeada") {
    const fechaTxt = target.canjeada_en
      ? new Date(target.canjeada_en).toLocaleDateString("es-CL")
      : "anteriormente";
    return {
      ok: false,
      message: `Esta Giftcard (${target.codigo}) ya fue canjeada el ${fechaTxt} y quedó invalidada para otras ocasiones.`,
      state,
    };
  }

  const ownerEmail = clientEmail?.trim() || state.clientProfile.correo;
  const nowIso = new Date().toISOString();
  const updatedGc: GiftcardSolicitud = {
    ...target,
    estado: "canjeada",
    canjeada_en: nowIso,
    canjeada_por: ownerEmail,
    para_correo: target.para_correo || ownerEmail,
  };

  const next: DemoStoreState = {
    ...state,
    giftcards: state.giftcards.map((g) => (g.id === target.id ? updatedGc : g)),
  };
  saveDemoState(next);

  return {
    ok: true,
    giftcard: updatedGc,
    message: `¡Giftcard ${updatedGc.codigo} (${updatedGc.servicio_nombre}) canjeada! Quedó registrada en tu cuenta e invalidada para otros usos.`,
    state: next,
  };
}


/**
 * Permite al Admin corregir el saldo exacto de puntos de una clienta (ej. si hubo un error)
 */
export function setClientPointsExact(
  clientId: string,
  exactPoints: number,
  motivo: string
): DemoStoreState {
  const state = loadDemoState();
  const safePts = Math.max(0, Math.round(exactPoints));
  const target = state.clientes.find((c) => c.id === clientId);
  if (!target) return state;

  const diff = safePts - target.puntos;
  const isActivePortalUser =
    target.esCuentaDemo ||
    target.correo.toLowerCase() === state.clientProfile.correo.toLowerCase();

  const nextClientes = state.clientes.map((c) =>
    c.id === clientId ? { ...c, puntos: safePts } : c
  );

  const nextProfile: ClientProfile = isActivePortalUser
    ? {
        ...state.clientProfile,
        puntos: safePts,
        historialPuntos: [
          {
            id: `pt-adj-${Date.now()}`,
            concepto: motivo.trim() || "Ajuste manual de puntos por administración",
            puntos: diff,
            fecha: "Recién",
          },
          ...state.clientProfile.historialPuntos,
        ],
      }
    : state.clientProfile;

  const next: DemoStoreState = {
    ...state,
    clientes: nextClientes,
    clientProfile: nextProfile,
  };
  saveDemoState(next);
  return next;
}

export function updateClientPointCoupon(
  codigo: string,
  partial: Partial<CuponPuntos>
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    clientProfile: {
      ...state.clientProfile,
      cupones: state.clientProfile.cupones.map((c) =>
        c.codigo === codigo ? { ...c, ...partial } : c
      ),
    },
  };
  saveDemoState(next);
  return next;
}

export function deleteClientPointCoupon(codigo: string): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    clientProfile: {
      ...state.clientProfile,
      cupones: state.clientProfile.cupones.filter((c) => c.codigo !== codigo),
    },
  };
  saveDemoState(next);
  return next;
}

export function updateGiftcardAdmin(
  id: string,
  partial: Partial<GiftcardSolicitud>
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    giftcards: state.giftcards.map((g) => {
      if (g.id !== id) return g;
      const merged = { ...g, ...partial };
      if (partial.estado === "aprobada") {
        merged.canjeada_en = undefined;
        merged.canjeada_por = undefined;
      } else if (partial.estado === "canjeada" && !merged.canjeada_en) {
        merged.canjeada_en = new Date().toISOString();
      }
      return merged;
    }),
  };
  saveDemoState(next);
  return next;
}

/**
 * Activa/asocia una Giftcard a la cuenta de la clienta para usarla al reservar una fecha
 * (si ya fue canjeada la rechaza como invalidada; queda disponible hasta confirmar la reserva).
 */
export function attachGiftcardToClientAccount(
  rawCode: string,
  clientEmail?: string
): {
  ok: boolean;
  message: string;
  giftcard?: GiftcardSolicitud;
  state: DemoStoreState;
} {
  const state = loadDemoState();
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, message: "Ingresa el código de la Giftcard.", state };
  }

  const target = state.giftcards.find((g) => g.codigo.toUpperCase() === code);
  if (!target) {
    return {
      ok: false,
      message: `No encontramos una Giftcard con el código "${code}".`,
      state,
    };
  }

  if (target.estado === "canjeada") {
    const fechaTxt = target.canjeada_en
      ? new Date(target.canjeada_en).toLocaleDateString("es-CL")
      : "anteriormente";
    return {
      ok: false,
      message: `Esta Giftcard (${target.codigo}) ya fue canjeada el ${fechaTxt} y quedó invalidada para otras ocasiones.`,
      state,
    };
  }

  const ownerEmail = clientEmail?.trim() || state.clientProfile.correo;
  const updated: GiftcardSolicitud = {
    ...target,
    para_correo: ownerEmail,
    estado: "aprobada",
  };

  const next: DemoStoreState = {
    ...state,
    giftcards: state.giftcards.map((g) => (g.id === target.id ? updated : g)),
  };
  saveDemoState(next);

  return {
    ok: true,
    giftcard: updated,
    message: `¡Giftcard ${updated.codigo} (${updated.servicio_nombre}) disponible en tu cuenta! Ahora elige la fecha para usarla (al confirmar tu cita quedará invalidada).`,
    state: next,
  };
}


// ==================== SEGURIDAD ADMIN (SESIÓN ÚNICA + CAMBIO DE CONTRASEÑA) ====================
export const ADMIN_SESSION_STORAGE_KEY = "lumica_admin_single_session_v1";

export function verifyAdminCredentials(email: string, password: string): boolean {
  const state = loadDemoState();
  return (
    email.trim().toLowerCase() === state.adminSecurity.adminEmail.toLowerCase() &&
    password === state.adminSecurity.passwordDemo
  );
}

export function startSingleAdminSession(): { sessionId: string; state: DemoStoreState } {
  const state = loadDemoState();
  const sessionId = `SES-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const nowIso = new Date().toISOString();
  const next: DemoStoreState = {
    ...state,
    adminSecurity: {
      ...state.adminSecurity,
      activeSessionId: sessionId,
      activeSessionStartedAt: nowIso,
    },
  };
  saveDemoState(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(ADMIN_SESSION_STORAGE_KEY, sessionId);
    } catch {
      // ignore
    }
  }
  return { sessionId, state: next };
}

export function updateAdminSecuritySettings(
  partial: Partial<Pick<AdminSecurityState, "singleSessionOnly" | "twoFactorEnabled">>
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    adminSecurity: { ...state.adminSecurity, ...partial },
  };
  saveDemoState(next);
  return next;
}

export function changeAdminPassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string
): { ok: true; sessionId: string; state: DemoStoreState } | { ok: false; error: string } {
  const state = loadDemoState();
  if (currentPassword !== state.adminSecurity.passwordDemo) {
    return { ok: false, error: "La contraseña actual no coincide." };
  }
  if (newPassword.length < 8) {
    return {
      ok: false,
      error: "La nueva contraseña debe tener al menos 8 caracteres.",
    };
  }
  if (newPassword !== confirmPassword) {
    return {
      ok: false,
      error: "Las dos contraseñas nuevas no coinciden. Vuelve a escribirlas igual.",
    };
  }
  if (newPassword === currentPassword) {
    return {
      ok: false,
      error: "La nueva contraseña debe ser distinta a la contraseña actual.",
    };
  }

  const newSessionId = `SES-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const nowIso = new Date().toISOString();
  const next: DemoStoreState = {
    ...state,
    adminSecurity: {
      ...state.adminSecurity,
      passwordDemo: newPassword,
      lastPasswordChange: nowIso,
      activeSessionId: newSessionId,
      activeSessionStartedAt: nowIso,
    },
  };
  saveDemoState(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(ADMIN_SESSION_STORAGE_KEY, newSessionId);
    } catch {
      // ignore
    }
  }
  return { ok: true, sessionId: newSessionId, state: next };
}


// ==================== ACCESO Y HORARIOS DE AYUDANTES ====================
export function verifyHelperCredentials(email: string, password: string): Profesional | null {
  const state = loadDemoState();
  const cleanEmail = email.trim().toLowerCase();
  const found = state.profesionales.find(
    (p) =>
      p.id !== NEGOCIO_LUMICA.especialista.id &&
      p.activo &&
      p.correoAcceso &&
      p.correoAcceso.trim().toLowerCase() === cleanEmail &&
      (p.passwordAcceso || "ayudante123") === password
  );
  return found ?? null;
}

export function updateHelperHorarios(
  profesionalId: string,
  horarios: HorarioAtencion[]
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    profesionales: state.profesionales.map((p) =>
      p.id === profesionalId ? { ...p, horariosPropios: horarios } : p
    ),
  };
  saveDemoState(next);
  return next;
}

export function addHelperBloqueo(
  profesionalId: string,
  input: {
    fecha_local: string;
    diaCompleto: boolean;
    hora_inicio: string;
    hora_fin: string;
    motivo: string;
  }
): DemoStoreState {
  const state = loadDemoState();
  const nuevo: BloqueoManual = {
    id: `b-hlp-${Date.now()}`,
    negocio_id: NEGOCIO_LUMICA.id,
    profesional_id: profesionalId,
    fecha_local: input.fecha_local,
    hora_inicio: input.hora_inicio,
    hora_fin: input.hora_fin,
    diaCompleto: input.diaCompleto,
    motivo: input.motivo.trim(),
  };
  const next: DemoStoreState = {
    ...state,
    bloqueos: [nuevo, ...state.bloqueos],
  };
  saveDemoState(next);
  return next;
}


export function updateBancoTransferencia(
  partial: Partial<BancoTransferencia>
): DemoStoreState {
  const state = loadDemoState();
  const next: DemoStoreState = {
    ...state,
    bancoTransferencia: {
      ...state.bancoTransferencia,
      ...partial,
    },
  };
  saveDemoState(next);
  return next;
}
