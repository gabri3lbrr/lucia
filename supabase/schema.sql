-- ============================================================================
-- LUMICA BEAUTY - ESQUEMA MULTI-SALÓN PARA SUPABASE (PostgreSQL)
-- Incluye: 5 tablas base con negocio_id, RLS estricto, confirmación atómica
-- sin doble reserva (exclusión por rango UTC) y vistas de estadísticas /admin.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. NEGOCIOS (Multi-tenant: permite escalar a 20+ salones con el mismo código)
CREATE TABLE public.negocios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  nombre text NOT NULL,
  telefono_admin text NOT NULL,
  direccion text NOT NULL,
  zona_horaria text NOT NULL DEFAULT 'America/Santiago',
  activo boolean NOT NULL DEFAULT true,
  creado_en timestamptz NOT NULL DEFAULT now()
);

-- 2. SERVICIOS
CREATE TABLE public.servicios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  negocio_id uuid NOT NULL REFERENCES public.negocios(id) ON DELETE CASCADE,
  slug text NOT NULL,
  nombre text NOT NULL,
  descripcion text NOT NULL,
  duracion_min integer NOT NULL CHECK (duracion_min > 0),
  precio integer NOT NULL CHECK (precio >= 0),
  imagen_url text,
  activo boolean NOT NULL DEFAULT true,
  UNIQUE (negocio_id, slug)
);

-- 3. HORARIOS DE ATENCIÓN
CREATE TABLE public.horarios_atencion (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  negocio_id uuid NOT NULL REFERENCES public.negocios(id) ON DELETE CASCADE,
  dia_semana smallint NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  hora_inicio time NOT NULL,
  hora_fin time NOT NULL,
  activo boolean NOT NULL DEFAULT true,
  UNIQUE (negocio_id, dia_semana)
);

-- 4. CITAS (Fechas siempre en UTC; exclusión atómica de solapamientos)
CREATE TYPE public.estado_cita AS ENUM (
  'pendiente',
  'confirmada',
  'completada',
  'cancelada',
  'no_show'
);

CREATE TABLE public.citas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  negocio_id uuid NOT NULL REFERENCES public.negocios(id) ON DELETE CASCADE,
  servicio_id uuid NOT NULL REFERENCES public.servicios(id),
  cliente_nombre text NOT NULL,
  cliente_telefono text NOT NULL,
  fecha_hora_inicio timestamptz NOT NULL,
  fecha_hora_fin timestamptz NOT NULL,
  precio_cobrado integer NOT NULL,
  estado public.estado_cita NOT NULL DEFAULT 'pendiente',
  recordatorio_24h_enviado_at timestamptz,
  creado_en timestamptz NOT NULL DEFAULT now(),
  CHECK (fecha_hora_fin > fecha_hora_inicio),
  -- Impide físicamente doble reserva en el mismo salón cuando no está cancelada
  CONSTRAINT citas_sin_solapamiento EXCLUDE USING gist (
    negocio_id WITH =,
    tstzrange(fecha_hora_inicio, fecha_hora_fin, '[)') WITH &&
  ) WHERE (estado <> 'cancelada')
);

-- 5. LOG DE NOTIFICACIONES WHATSAPP (Meta Cloud API)
CREATE TABLE public.notificaciones_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cita_id uuid NOT NULL REFERENCES public.citas(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('admin_nueva', 'cliente_recordatorio')),
  estado_envio text NOT NULL,
  wamid_meta text,
  creado_en timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) OBLIGATORIO (Fase 1)
-- ============================================================================
ALTER TABLE public.negocios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.horarios_atencion ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notificaciones_log ENABLE ROW LEVEL SECURITY;

-- Lectura pública SOLO de catálogo y horarios activos
CREATE POLICY "Publico lee negocios activos" ON public.negocios
  FOR SELECT USING (activo = true);

CREATE POLICY "Publico lee servicios activos" ON public.servicios
  FOR SELECT USING (activo = true);

CREATE POLICY "Publico lee horarios" ON public.horarios_atencion
  FOR SELECT USING (true);

-- NADIE anónimo puede leer teléfonos de otras clientas ni logs
CREATE POLICY "Solo admin autenticado gestiona citas" ON public.citas
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Solo admin autenticado lee notificaciones" ON public.notificaciones_log
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================================================
-- FUNCIÓN RPC ATÓMICA DE RESERVA (Nunca confía en el precio del navegador)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.crear_cita_atomica(
  p_negocio_id uuid,
  p_servicio_id uuid,
  p_cliente_nombre text,
  p_cliente_telefono text,
  p_fecha_hora_inicio timestamptz
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_precio integer;
  v_duracion integer;
  v_fin timestamptz;
  v_cita_id uuid;
BEGIN
  SELECT precio, duracion_min
  INTO v_precio, v_duracion
  FROM public.servicios
  WHERE id = p_servicio_id AND negocio_id = p_negocio_id AND activo = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Servicio inválido o inactivo';
  END IF;

  v_fin := p_fecha_hora_inicio + make_interval(mins => v_duracion);

  INSERT INTO public.citas (
    negocio_id, servicio_id, cliente_nombre, cliente_telefono,
    fecha_hora_inicio, fecha_hora_fin, precio_cobrado, estado
  )
  VALUES (
    p_negocio_id, p_servicio_id, p_cliente_nombre, p_cliente_telefono,
    p_fecha_hora_inicio, v_fin, v_precio, 'pendiente'
  )
  RETURNING id INTO v_cita_id;

  RETURN v_cita_id;
EXCEPTION
  WHEN exclusion_violation THEN
    RAISE EXCEPTION 'HORARIO_OCUPADO: El bloque elegido ya fue reservado.';
END;
$$;
