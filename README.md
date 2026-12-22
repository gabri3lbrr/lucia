# Lumica Beauty 🎀 — Demo Arquitectura Híbrida (Next.js + Supabase + WhatsApp)

Demo funcional y visual diseñada para **Lumica Beauty** (Ovalle, Chile), siguiendo la arquitectura híbrida recomendada para salones de belleza escalables (multi-salón con `negocio_id`).

## Qué incluye esta demo

### 1. Rutas públicas pre-renderizadas (SEO instantáneo + Open Graph + JSON-LD)
- `/` — Portada principal con tarjeta flotante de servicios destacados, catálogo filtrable de los 15 servicios, ficha de Lucía Michea, paso a paso, banner de Giftcards y mapa interactivo de Ovalle.
- `/servicios` y `/servicios/[slug]` — 15 páginas estáticas independientes (una por servicio) con `<title>` y `<meta description>` únicos.
- `/ubicacion` — Dirección, horarios, teléfono y mapa con ruta directa.
- `/preguntas-frecuentes` — FAQ con datos estructurados `FAQPage`.
- `/sitemap.xml` y `/robots.txt` — Bloqueando `/admin` y exponiendo únicamente URLs comerciales.

### 2. Rutas interactivas (Modo SPA / Cliente)
- `/reservar` — Agendador de 4 pasos con barra de progreso, filtro por categoría, disponibilidad semanal real según `duracion_min` y citas existentes, lista de espera en días sin cupo, códigos promocionales (`LUMICA10`, `AMIGAS2026`, `GC-DEMO-2026` o cupones canjeados por puntos), prevención atómica de doble reserva y vista previa de los 3 mensajes del Bot WhatsApp.
- `/mi-cuenta` — Portal de Clienta con cuenta de prueba (`clienta@lumicabeauty.cl` / `demo123`): Mis Reservas + reservador rápido, Ofertas, Canjear Puntos (Club Lumica), Profesionales y Servicios, Mis Datos, Centro de Ayuda, Políticas y Contacto.
- `/giftcards` — Diseñador de Giftcard con vista previa en vivo, datos de transferencia con botón "Copiar", subida de comprobante y generación de código canjeable en `/reservar`.
- `/admin` — Panel protegido con login (`admin@lumicabeauty.cl` / `lumica2026`):
  - **Agenda & Citas**: cambio rápido de estado y botón **Cancelar** (cancela para el salón y la clienta, libera la hora y deja listo el aviso por WhatsApp).
  - **Servicios**: agregar, editar (nombre, precio, tiempo, categoría, descripción), ocultar/mostrar, eliminar y ajustar precios de forma masiva.
  - **Cupones**: crear, pausar, eliminar y asignar cupones a todas las clientas o a una clienta específica (se refleja en `/mi-cuenta` y `/reservar`).
  - **Bot WhatsApp**: configuración del nuevo número independiente, hora del recordatorio del mismo día y vista previa/simulación de los 3 mensajes automáticos.
  - **Estadísticas & Excel (Lazy Loaded)**: filtro por semana, por mes o año completo, descarga directa a Excel (`.csv` UTF-8) de ventas, servicios y resumen mensual, más impresión / PDF.
  - **Horarios & Bloqueos**: activa/desactiva días o agrega bloqueos manuales que impactan al instante `/reservar`.

### 3. Base de datos lista para producción
- `supabase/schema.sql`: 5 tablas multi-tenant (`negocios`, `servicios`, `horarios_atencion`, `citas`, `notificaciones_log`), RLS obligatorio, restricción `EXCLUDE USING gist` anti doble-reserva y función RPC `crear_cita_atomica`.

## Cómo ejecutar en local

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`.
