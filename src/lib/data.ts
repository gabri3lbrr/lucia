export type ServiceCategory = "Pestañas" | "Cejas" | "Uñas" | "Combos";

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  "Pestañas",
  "Cejas",
  "Uñas",
  "Combos",
];

export const SERVICE_IMAGE_PRESETS: Array<{ label: string; url: string; categoria: ServiceCategory }> = [
  { label: "Lifting de pestañas", url: "/images/gallery-lashes.jpg", categoria: "Pestañas" },
  { label: "Diseño y laminado de cejas", url: "/images/service-brows.jpg", categoria: "Cejas" },
  { label: "Manicure y esmaltado", url: "/images/gallery-nails.jpg", categoria: "Uñas" },
  { label: "Combo mirada + uñas", url: "/images/service-combo.jpg", categoria: "Combos" },
  { label: "Estudio Lumica", url: "/images/lucia-studio.jpg", categoria: "Combos" },
];

export function defaultImageForCategory(categoria: ServiceCategory): string {
  switch (categoria) {
    case "Pestañas":
      return "/images/gallery-lashes.jpg";
    case "Cejas":
      return "/images/service-brows.jpg";
    case "Uñas":
      return "/images/gallery-nails.jpg";
    case "Combos":
    default:
      return "/images/service-combo.jpg";
  }
}

export interface Negocio {
  id: string;
  slug: string;
  nombre: string;
  nombreConEmoji: string;
  ciudad: string;
  region: string;
  direccion: string;
  telefonoAdmin: string;
  telefonoDisplay: string;
  correo: string;
  instagramHandle: string;
  instagramUrl: string;
  zonaHoraria: string;
  horarioResumen: string;
  activo: boolean;
  especialista: {
    id: string;
    nombre: string;
    nombreCorto: string;
    experiencia: string;
    especialidades: string[];
    bio: string;
    fotoUrl: string;
  };
  bancoDemo: {
    banco: string;
    tipoCuenta: string;
    numeroCuenta: string;
    titular: string;
    rut: string;
    correo: string;
  };
}

export interface Servicio {
  id: string;
  negocio_id: string;
  slug: string;
  nombre: string;
  descripcionCorta: string;
  descripcionCompleta: string;
  incluye: string[];
  mostrarIncluye?: boolean;
  duracion_min: number;
  precio: number;
  categoria: ServiceCategory;
  recomendado?: boolean;
  destacadoHero?: boolean;
  imagen_url: string;
  activo: boolean;
}

export interface HorarioAtencion {
  id: string;
  negocio_id: string;
  dia_semana: number; // 0 = Domingo ... 6 = Sábado
  nombreDia: string;
  hora_inicio: string; // "08:30"
  hora_fin: string; // "20:00"
  activo: boolean;
}

export type EstadoCita =
  | "pendiente"
  | "confirmada"
  | "completada"
  | "cancelada"
  | "no_show";

export interface Profesional {
  id: string;
  nombre: string;
  nombreCorto: string;
  rol: string;
  titulo?: string; // ej. "Esteticista Integral · Certificada en Técnica Coreana"
  experiencia: string;
  especialidades: string[];
  bio: string;
  instagramUrl?: string;
  correoAcceso?: string;
  passwordAcceso?: string;
  horariosPropios?: HorarioAtencion[];
  fotoUrl?: string;
  activo: boolean;
}

export interface Cita {
  id: string;
  negocio_id: string;
  servicio_id: string;
  profesional_id?: string;
  profesional_nombre: string;
  cliente_nombre: string;
  cliente_telefono: string;
  cliente_correo?: string;
  notas?: string;
  fecha_local: string; // YYYY-MM-DD (America/Santiago)
  hora_inicio_local: string; // HH:mm
  hora_fin_local: string; // HH:mm
  fecha_hora_inicio: string; // UTC ISO
  fecha_hora_fin: string; // UTC ISO
  precio_cobrado: number;
  codigo_promo?: string;
  estado: EstadoCita;
  motivo_cancelacion?: string;
  archivada_agenda?: boolean;
  recordatorio_24h_enviado_at: string | null;
  creado_en: string;
}

export interface BloqueoManual {
  id: string;
  negocio_id: string;
  profesional_id?: string; // si está definido, bloquea solo a esa especialista/ayudante
  fecha_local: string; // YYYY-MM-DD
  hora_inicio: string; // HH:mm
  hora_fin: string; // HH:mm
  diaCompleto?: boolean;
  motivo: string;
}

export interface NotificacionLog {
  id: string;
  cita_id: string;
  tipo: "admin_nueva" | "cliente_recordatorio" | "webhook_confirmacion" | "cliente_cancelacion";
  estado_envio: "enviado" | "entregado" | "leido" | "pendiente";
  wamid_meta: string;
  creado_en: string;
}

export interface GiftcardSolicitud {
  id: string;
  codigo: string;
  servicio_id: string | null;
  servicio_nombre: string;
  monto: number;
  para_nombre: string;
  para_correo?: string;
  de_nombre: string;
  mensaje?: string;
  comprador_nombre: string;
  comprador_correo: string;
  comprador_telefono?: string;
  comprobante_nombre?: string;
  estado: "pendiente_validacion" | "aprobada" | "canjeada";
  canjeada_en?: string;
  canjeada_por?: string;
  creado_en: string;
}

export const NEGOCIO_LUMICA: Negocio = {
  id: "neg-lumica-01",
  slug: "lumica-beauty",
  nombre: "Lumica Beauty",
  nombreConEmoji: "Lumica Beauty",
  ciudad: "Ovalle",
  region: "Coquimbo",
  direccion: "Miguel Aguirre #373, Ovalle, Chile.",
  telefonoAdmin: "56989274090",
  telefonoDisplay: "+569 89274090",
  correo: "Lumicabeauty1@gmail.com",
  instagramHandle: "@lumicabeauty",
  instagramUrl: "https://www.instagram.com/",
  zonaHoraria: "America/Santiago",
  horarioResumen: "Lunes a sábado 08:30 - 20:00",
  activo: true,
  especialista: {
    id: "prof-lucia-01",
    nombre: "Lucía Michea",
    nombreCorto: "LUCÍA",
    experiencia: "5 años de experiencia",
    especialidades: ["Lifting de pestañas", "Laminado de cejas", "Manicure"],
    bio: "Especialista en lifting de pestañas, diseño y laminado de cejas, realiza también servicios de manicure y esmaltado permanente.",
    fotoUrl: "/images/lucia-perfil.jpg",
  },
  bancoDemo: {
    banco: "Banco Santander",
    tipoCuenta: "Cuenta Corriente",
    numeroCuenta: "8158-5083 (Demo)",
    titular: "Lucía Michea",
    rut: "19.303.XXX-X",
    correo: "lumicabeauty1@gmail.com",
  },
};

export const HORARIOS_DEFAULT: HorarioAtencion[] = [
  { id: "h-0", negocio_id: "neg-lumica-01", dia_semana: 0, nombreDia: "Domingo", hora_inicio: "09:00", hora_fin: "14:00", activo: false },
  { id: "h-1", negocio_id: "neg-lumica-01", dia_semana: 1, nombreDia: "Lunes", hora_inicio: "08:30", hora_fin: "20:00", activo: true },
  { id: "h-2", negocio_id: "neg-lumica-01", dia_semana: 2, nombreDia: "Martes", hora_inicio: "08:30", hora_fin: "20:00", activo: true },
  { id: "h-3", negocio_id: "neg-lumica-01", dia_semana: 3, nombreDia: "Miércoles", hora_inicio: "08:30", hora_fin: "20:00", activo: true },
  { id: "h-4", negocio_id: "neg-lumica-01", dia_semana: 4, nombreDia: "Jueves", hora_inicio: "08:30", hora_fin: "20:00", activo: true },
  { id: "h-5", negocio_id: "neg-lumica-01", dia_semana: 5, nombreDia: "Viernes", hora_inicio: "08:30", hora_fin: "20:00", activo: true },
  { id: "h-6", negocio_id: "neg-lumica-01", dia_semana: 6, nombreDia: "Sábado", hora_inicio: "08:30", hora_fin: "20:00", activo: true },
];

export const SERVICIOS_LUMICA: Servicio[] = [
  {
    id: "srv-1",
    negocio_id: "neg-lumica-01",
    slug: "diseno-de-cejas",
    nombre: "Diseño de cejas",
    descripcionCorta: "Análisis y diseño personalizado según tu rostro, con perfilado de precisión.",
    descripcionCompleta:
      "Este servicio consiste en el análisis y diseño personalizado de tus cejas según la morfología de tu rostro (visagismo), perfilado preciso y acabado limpio para resaltar tu mirada natural.",
    incluye: ["Mapeo y visagismo personalizado", "Perfilado de precisión", "Hidratación y fijación final"],
    duracion_min: 30,
    precio: 10000,
    categoria: "Cejas",
    destacadoHero: true,
    imagen_url: "/images/service-brows.jpg",
    activo: true,
  },
  {
    id: "srv-2",
    negocio_id: "neg-lumica-01",
    slug: "esmaltado-permanente-simple",
    nombre: "Esmaltado permanente simple (1 color)",
    descripcionCorta: "Manicure profesional combinada y esmaltado permanente en 1 tono a elección.",
    descripcionCompleta:
      "Servicio de manicure profesional que consiste en la preparación de cutículas, limado estructurado y aplicación de esmaltado permanente en 1 tono a elección con brillo espejo de larga duración.",
    incluye: ["Manicure combinada y limpieza de cutículas", "Base niveladora protectora", "Color permanente (1 tono) + Top coat"],
    duracion_min: 80,
    precio: 18000,
    categoria: "Uñas",
    imagen_url: "/images/gallery-nails.jpg",
    activo: true,
  },
  {
    id: "srv-3",
    negocio_id: "neg-lumica-01",
    slug: "laminado-de-cejas",
    nombre: "Laminado de cejas",
    descripcionCorta: "Cejas más ordenadas, simétricas y con mayor volumen visual + nutrición.",
    descripcionCompleta:
      "Este servicio permite obtener unas cejas más ordenadas, simétricas y con mayor volumen visual gracias a un tratamiento semipermanente que alinea cada vello y nutre con keratina.",
    incluye: ["Laminado estructurante", "Diseño y perfilado", "Nutrición intensiva con keratina"],
    duracion_min: 60,
    precio: 20000,
    categoria: "Cejas",
    destacadoHero: true,
    imagen_url: "/images/service-brows.jpg",
    activo: true,
  },
  {
    id: "srv-4",
    negocio_id: "neg-lumica-01",
    slug: "esmaltado-permanente-con-diseno",
    nombre: "Esmaltado permanente con diseño",
    descripcionCorta: "Manicure profesional y esmaltado permanente con diseños personalizados.",
    descripcionCompleta:
      "Servicio de manicure profesional que consiste en la aplicación de esmaltado permanente con diseños personalizados a mano alzada, francesa, efectos perlados o detalles minimalistas.",
    incluye: ["Manicure combinada", "Base niveladora de alta adherencia", "Diseño personalizado + sellado brillante"],
    duracion_min: 100,
    precio: 23000,
    categoria: "Uñas",
    destacadoHero: true,
    imagen_url: "/images/gallery-nails.jpg",
    activo: true,
  },
  {
    id: "srv-5",
    negocio_id: "neg-lumica-01",
    slug: "lifting-de-pestanas",
    nombre: "Lifting de pestañas",
    descripcionCorta: "Eleva y curva tus pestañas naturales desde la raíz con efecto de 6 a 8 semanas.",
    descripcionCompleta:
      "Tratamiento que eleva y curva las pestañas naturales desde la raíz, logrando un efecto de mayor longitud y apertura en la mirada por 6 a 8 semanas sin necesidad de extensiones.",
    incluye: ["Evaluación de curvatura ideal", "Lifting profesional + tinte negro", "Hidratación nutritiva con botox de pestañas"],
    duracion_min: 90,
    precio: 25000,
    categoria: "Pestañas",
    recomendado: true,
    destacadoHero: true,
    imagen_url: "/images/gallery-lashes.jpg",
    activo: true,
  },
  {
    id: "srv-6",
    negocio_id: "neg-lumica-01",
    slug: "lifting-pestanas-tecnica-coreana",
    nombre: "Lifting de Pestañas Técnica COREANA",
    descripcionCorta: "Tratamiento ultra nutritivo con activos suaves que cuidan la salud de tu pestaña.",
    descripcionCompleta:
      "El lifting de pestañas con técnica coreana es un tratamiento de última generación formulado con activos suaves y reparadores que elevan desde la raíz cuidando al máximo la salud y elasticidad de tu pestaña natural.",
    incluye: ["Fórmula coreana ultra nutritiva", "Curvatura personalizada de precisión", "Tinte + sellado de keratina y péptidos"],
    duracion_min: 90,
    precio: 30000,
    categoria: "Pestañas",
    recomendado: true,
    destacadoHero: true,
    imagen_url: "/images/gallery-lashes.jpg",
    activo: true,
  },
  {
    id: "srv-7",
    negocio_id: "neg-lumica-01",
    slug: "lifting-pestanas-diseno-cejas",
    nombre: "Lifting de pestañas + diseño de cejas",
    descripcionCorta: "Promoción de ambos servicios realizados simultáneamente en una sola cita.",
    descripcionCompleta:
      "Promoción de ambos servicios realizados simultáneamente en una sola cita para transformar tu mirada con pestañas elevadas y cejas perfectamente diseñadas.",
    incluye: ["Lifting de pestañas completo", "Diseño y perfilado de cejas", "Ahorro promocional en combo"],
    duracion_min: 90,
    precio: 32000,
    categoria: "Combos",
    imagen_url: "/images/service-combo.jpg",
    activo: true,
  },
  {
    id: "srv-8",
    negocio_id: "neg-lumica-01",
    slug: "lifting-coreana-diseno-cejas",
    nombre: "Lifting de Pestañas Técnica COREANA + Diseño de cejas",
    descripcionCorta: "Promoción simultánea de Lifting Técnica Coreana + diseño personalizado de cejas.",
    descripcionCompleta:
      "Promoción de ambos servicios realizados simultáneamente, combinando el Lifting Técnica Coreana de alta nutrición con el diseño de cejas personalizado.",
    incluye: ["Lifting de Pestañas Técnica COREANA", "Diseño y visagismo de cejas", "Nutrición post-tratamiento"],
    duracion_min: 90,
    precio: 37000,
    categoria: "Combos",
    imagen_url: "/images/service-combo.jpg",
    activo: true,
  },
  {
    id: "srv-9",
    negocio_id: "neg-lumica-01",
    slug: "lifting-pestanas-esmaltado-permanente",
    nombre: "Lifting de pestañas + Esmaltado permanente",
    descripcionCorta: "DESDE $39.000 (esmaltado simple de 1 color). Retiro y diseños se pagan adicional.",
    descripcionCompleta:
      "Combo favorito del salón: DESDE $39.000 (esmaltado simple de 1 color). Renueva tu mirada y tus manos en una experiencia relajante. Retiro de esmalte anterior y diseños se pagan adicional.",
    incluye: ["Lifting de pestañas + nutrición", "Esmaltado permanente simple (1 color)", "Sesión completa de 180 minutos"],
    duracion_min: 180,
    precio: 39000,
    categoria: "Combos",
    recomendado: true,
    destacadoHero: true,
    imagen_url: "/images/service-combo.jpg",
    activo: true,
  },
  {
    id: "srv-10",
    negocio_id: "neg-lumica-01",
    slug: "lifting-pestanas-laminado-cejas",
    nombre: "Lifting de pestañas + laminado de cejas",
    descripcionCorta: "Promoción de ambos servicios simultáneos para una mirada luminosa y definida.",
    descripcionCompleta:
      "Promoción de ambos servicios realizados simultáneamente para lograr el efecto mirada despejada, luminosa y sofisticada durante semanas.",
    incluye: ["Lifting de pestañas clásico", "Laminado de cejas + perfilado", "Nutrición intensiva doble"],
    duracion_min: 90,
    precio: 40000,
    categoria: "Combos",
    imagen_url: "/images/service-combo.jpg",
    activo: true,
  },
  {
    id: "srv-11",
    negocio_id: "neg-lumica-01",
    slug: "promocion-lifting-amigas",
    nombre: "Promoción Lifting amigas",
    descripcionCorta: "2 lifting de pestañas en promoción a $44.000 ($22.000 cada una).",
    descripcionCompleta:
      "2 lifting de pestañas en promoción a $44.000 ($22.000 cada una). Perfecto para agendar junto a tu mejor amiga, hermana o mamá y disfrutar juntas de Lumica Beauty.",
    incluye: ["2 tratamientos completos de Lifting de pestañas", "Tinte y nutrición para ambas", "Precio especial dúo"],
    duracion_min: 90,
    precio: 44000,
    categoria: "Pestañas",
    imagen_url: "/images/gallery-lashes.jpg",
    activo: true,
  },
  {
    id: "srv-12",
    negocio_id: "neg-lumica-01",
    slug: "lifting-coreana-laminado-cejas",
    nombre: "Lifting de Pestañas Técnica COREANA + Laminado de cejas",
    descripcionCorta: "Combinación premium de mirada: Lifting Coreano + Laminado de cejas.",
    descripcionCompleta:
      "Nuestra combinación premium de mirada: Lifting de Pestañas Técnica Coreana junto a Laminado de Cejas estructurado en la misma sesión.",
    incluye: ["Lifting Técnica COREANA", "Laminado de cejas + diseño", "Sérum reparador de péptidos"],
    duracion_min: 90,
    precio: 45000,
    categoria: "Combos",
    imagen_url: "/images/service-combo.jpg",
    activo: true,
  },
  {
    id: "srv-13",
    negocio_id: "neg-lumica-01",
    slug: "lifting-esmaltado-diseno-cejas",
    nombre: "Lifting de pestañas + Esmaltado permanente + Diseño de cejas",
    descripcionCorta: "DESDE $49.000 (esmaltado simple de 1 color). Retiro y diseños adicional.",
    descripcionCompleta:
      "Pack belleza integral: DESDE $49.000 (esmaltado simple de 1 color). Incluye lifting de pestañas, manicure permanente y diseño de cejas. Retiro de esmalte y diseños se pagan adicional.",
    incluye: ["Lifting de pestañas", "Esmaltado permanente simple (1 color)", "Diseño de cejas personalizado"],
    duracion_min: 180,
    precio: 49000,
    categoria: "Combos",
    imagen_url: "/images/service-combo.jpg",
    activo: true,
  },
  {
    id: "srv-14",
    negocio_id: "neg-lumica-01",
    slug: "promocion-lifting-amigas-coreana",
    nombre: "Promoción Lifting amigas TÉCNICA COREANA",
    descripcionCorta: "2 lifting de pestañas TÉCNICA COREANA en promoción a $50.000 ($25.000 c/u).",
    descripcionCompleta:
      "2 lifting de pestañas TÉCNICA COREANA en promoción a $50.000 ($25.000 cada una). Disfruten juntas el tratamiento más delicado y duradero del estudio.",
    incluye: ["2 Lifting Técnica COREANA", "Tratamiento reparador con keratina", "Precio especial dúo"],
    duracion_min: 90,
    precio: 50000,
    categoria: "Pestañas",
    imagen_url: "/images/gallery-lashes.jpg",
    activo: true,
  },
  {
    id: "srv-15",
    negocio_id: "neg-lumica-01",
    slug: "lifting-esmaltado-laminado-cejas",
    nombre: "Lifting de pestañas + Esmaltado permanente + Laminado de cejas",
    descripcionCorta: "DESDE $58.000 (esmaltado simple de 1 color). Retiro y diseños adicional.",
    descripcionCompleta:
      "La experiencia completa Lumica Beauty: DESDE $58.000 (esmaltado simple de 1 color). Pestañas, cejas laminadas y manicure permanente en una sesión exclusiva. Retiro de esmalte y diseños se pagan adicional.",
    incluye: ["Lifting de pestañas completo", "Laminado de cejas", "Esmaltado permanente simple (1 color)"],
    duracion_min: 180,
    precio: 58000,
    categoria: "Combos",
    imagen_url: "/images/service-combo.jpg",
    activo: true,
  },
];

export const FAQS_LUMICA = [
  {
    pregunta: "¿Cómo debo asistir a mi cita de Lifting de Pestañas?",
    respuesta:
      "Te recomendamos llegar con tus pestañas completamente limpias, sin máscara de pestañas ni aceites, y sin lentes de contacto puestos durante el procedimiento.",
  },
  {
    pregunta: "¿Cuánto dura el efecto del Lifting de Pestañas y Laminado de Cejas?",
    respuesta:
      "El lifting de pestañas dura entre 6 y 8 semanas acompañando el ciclo natural de tu pestaña. El laminado de cejas se mantiene ordenado y definido entre 5 y 6 semanas.",
  },
  {
    pregunta: "¿Cuál es la diferencia entre el Lifting clásico y la Técnica Coreana?",
    respuesta:
      "La Técnica Coreana utiliza lociones de última generación libres de tioglicolato agresivo y ricas en cisteamina y péptidos, logrando una curvatura más estilizada, suave y reparadora incluso en pestañas finas.",
  },
  {
    pregunta: "¿Debo pagar abono o confirmar mi hora?",
    respuesta:
      "Al reservar en nuestra web recibes el resumen inmediato y un recordatorio automático por WhatsApp 24 horas antes. Si necesitas reagendar, avísanos con al menos 12 horas de anticipación.",
  },
  {
    pregunta: "¿Cómo funcionan las Giftcards de Lumica Beauty?",
    respuesta:
      "Puedes elegir un servicio específico o monto en la sección Giftcards, transferir el valor y subir tu comprobante. Al validar el pago, emitimos un código único (GC-XXXX-XXXX) con vigencia de 1 mes.",
  },
  {
    pregunta: "¿El esmaltado permanente incluye retiro de esmalte anterior?",
    respuesta:
      "Los precios publicados corresponden al servicio base (esmaltado simple de 1 color o con diseño). El retiro de esmaltado anterior de otro salón y diseños complejos se cotizan como adicional.",
  },
];

export function formatCLP(amount: number): string {
  return "$" + Math.round(amount).toLocaleString("es-CL");
}

export function truncateText(text: string, maxChars = 95): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  return clean.slice(0, maxChars).trimEnd() + "...";
}

export function getServiceBySlug(slug: string): Servicio | undefined {
  return SERVICIOS_LUMICA.find((s) => s.slug === slug);
}

export function getServiceById(id: string): Servicio | undefined {
  return SERVICIOS_LUMICA.find((s) => s.id === id);
}
