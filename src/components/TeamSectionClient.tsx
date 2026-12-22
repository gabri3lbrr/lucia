"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Award, Instagram, Sparkles } from "lucide-react";
import { NEGOCIO_LUMICA, Profesional } from "@/lib/data";
import { loadDemoState } from "@/lib/demo-store";

export function TeamSectionClient() {
  const [equipoEyebrow, setEquipoEyebrow] = useState("QUIÉN TE ATIENDE");
  const [equipoTitulo, setEquipoTitulo] = useState(`El equipo de ${NEGOCIO_LUMICA.nombre}`);
  const [profesionales, setProfesionales] = useState<Profesional[]>([
    {
      id: NEGOCIO_LUMICA.especialista.id,
      nombre: NEGOCIO_LUMICA.especialista.nombre,
      nombreCorto: NEGOCIO_LUMICA.especialista.nombreCorto,
      rol: "Fundadora & Especialista Principal",
      experiencia: NEGOCIO_LUMICA.especialista.experiencia,
      especialidades: NEGOCIO_LUMICA.especialista.especialidades,
      bio: NEGOCIO_LUMICA.especialista.bio,
      instagramUrl: NEGOCIO_LUMICA.instagramUrl,
      fotoUrl: NEGOCIO_LUMICA.especialista.fotoUrl,
      activo: true,
    },
  ]);

  useEffect(() => {
    const sync = () => {
      const s = loadDemoState();
      setProfesionales(s.profesionales.filter((p) => p.activo));
      if (s.siteContent.equipoEyebrow !== undefined) {
        setEquipoEyebrow(s.siteContent.equipoEyebrow);
      }
      if (s.siteContent.equipoTitulo !== undefined) {
        setEquipoTitulo(s.siteContent.equipoTitulo);
      }
    };
    sync();
    window.addEventListener("lumica-store-updated", sync);
    return () => window.removeEventListener("lumica-store-updated", sync);
  }, []);

  const count = profesionales.length;

  function resolveInstagram(prof: Profesional): string | null {
    if (prof.instagramUrl !== undefined) {
      return prof.instagramUrl.trim() || null;
    }
    if (prof.id === NEGOCIO_LUMICA.especialista.id) {
      return NEGOCIO_LUMICA.instagramUrl;
    }
    return null;
  }

  function renderSubtitle(prof: Profesional) {
    const parts = [prof.rol?.trim(), prof.experiencia?.trim()].filter(Boolean);
    if (parts.length === 0) return null;
    return (
      <p className="text-xs sm:text-sm font-medium text-ink-subtle mt-1">
        {parts.join(" · ")}
      </p>
    );
  }

  const sectionHeader = (
    <div className="text-center max-w-xl mx-auto">
      {equipoEyebrow.trim() && (
        <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-lumica-500">
          {equipoEyebrow}
        </p>
      )}
      {equipoTitulo.trim() && (
        <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-ink">
          {equipoTitulo}
        </h2>
      )}
    </div>
  );

  // 1 integrante: tarjeta protagonista centrada en el medio completo
  if (count === 1) {
    const prof = profesionales[0];
    const igUrl = resolveInstagram(prof);
    return (
      <>
        {sectionHeader}
        <div className="mt-8 max-w-4xl mx-auto">
          <div className="rounded-3xl bg-white border border-gray-200/80 shadow-card overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-5 relative min-h-[280px] sm:min-h-[340px] bg-lumica-50 flex items-center justify-center overflow-hidden">
              {prof.fotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={prof.fotoUrl}
                  alt={prof.nombre}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-24 h-24 rounded-full bg-giftcard-gradient text-white font-serif text-4xl font-bold flex items-center justify-center shadow-pink">
                    {prof.nombre.slice(0, 1).toUpperCase()}
                  </div>
                  {prof.rol && (
                    <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white border border-lumica-200 px-3 py-0.5 text-xs font-semibold text-lumica-600">
                      <Sparkles className="w-3.5 h-3.5" /> {prof.rol}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="md:col-span-7 p-6 sm:p-9 flex flex-col justify-center">
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-ink">{prof.nombre}</h3>
              {renderSubtitle(prof)}

              {prof.titulo?.trim() && (
                <div className="mt-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FFF1F7] to-amber-50/70 border border-lumica-200 px-3 py-1 text-xs font-bold text-lumica-700">
                    <Award className="w-3.5 h-3.5 text-lumica-500 shrink-0" />
                    {prof.titulo}
                  </span>
                </div>
              )}

              {prof.especialidades.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {prof.especialidades.map((esp) => (
                    <span
                      key={esp}
                      className="rounded-full bg-lumica-50 border border-lumica-200/70 text-lumica-600 text-xs font-semibold px-3 py-1"
                    >
                      {esp}
                    </span>
                  ))}
                </div>
              )}

              {prof.bio?.trim() && (
                <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-ink-muted whitespace-pre-line">
                  {prof.bio}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href={`/reservar?profesional=${prof.id}`}
                  className="inline-flex items-center justify-center rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs sm:text-sm font-semibold px-5 py-2.5 shadow-pink transition-all"
                >
                  Reservar con {prof.nombre.split(" ")[0]}
                </Link>
                {igUrl && (
                  <a
                    href={igUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 hover:border-lumica-300 bg-white text-ink text-xs sm:text-sm font-medium px-4 py-2.5 transition-all"
                  >
                    <Instagram className="w-4 h-4 text-lumica-500" />
                    Ver trabajos en Instagram
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // 2 integrantes: divide el espacio en 2 columnas; 3 o más: máximo 3 columnas
  const gridClass =
    count === 2
      ? "mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto"
      : "mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6";

  return (
    <>
      {sectionHeader}
      <div className={gridClass}>
        {profesionales.slice(0, 3).map((prof) => {
          const igUrl = resolveInstagram(prof);
          return (
            <article
              key={prof.id}
              className="rounded-3xl bg-white border border-gray-200/80 shadow-card overflow-hidden flex flex-col justify-between transition-all hover:border-lumica-200"
            >
              <div>
                <div className="relative aspect-[4/3] w-full bg-lumica-50 flex items-center justify-center overflow-hidden">
                  {prof.fotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={prof.fotoUrl}
                      alt={prof.nombre}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-6 text-center">
                      <div className="w-20 h-20 rounded-full bg-giftcard-gradient text-white font-serif text-3xl font-bold flex items-center justify-center shadow-pink">
                        {prof.nombre.slice(0, 1).toUpperCase()}
                      </div>
                      {prof.rol && (
                        <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white border border-lumica-200 px-3 py-0.5 text-[11px] font-semibold text-lumica-600">
                          <Sparkles className="w-3 h-3" /> {prof.rol}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="p-6">
                  <h3 className="font-serif text-2xl font-bold text-ink">{prof.nombre}</h3>
                  {renderSubtitle(prof)}

                  {prof.titulo?.trim() && (
                    <div className="mt-2">
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FFF1F7] to-amber-50/70 border border-lumica-200 px-2.5 py-1 text-[11px] font-bold text-lumica-700">
                        <Award className="w-3.5 h-3.5 text-lumica-500 shrink-0" />
                        {prof.titulo}
                      </span>
                    </div>
                  )}

                  {prof.especialidades.length > 0 && (
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {prof.especialidades.map((esp) => (
                        <span
                          key={esp}
                          className="rounded-full bg-lumica-50 border border-lumica-200/70 text-lumica-600 text-[11px] font-semibold px-2.5 py-0.5"
                        >
                          {esp}
                        </span>
                      ))}
                    </div>
                  )}

                  {prof.bio?.trim() && (
                    <p className="mt-3.5 text-sm leading-relaxed text-ink-muted whitespace-pre-line">
                      {prof.bio}
                    </p>
                  )}
                </div>
              </div>

              <div className="px-6 pb-6 pt-2 flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/reservar?profesional=${prof.id}`}
                  className="flex-1 inline-flex items-center justify-center rounded-xl bg-lumica-500 hover:bg-lumica-600 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 shadow-pink transition-all"
                >
                  Reservar con {prof.nombre.split(" ")[0]}
                </Link>
                {igUrl && (
                  <a
                    href={igUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                    className="inline-flex items-center justify-center rounded-xl border border-gray-200 hover:border-lumica-300 bg-white text-ink p-2.5 transition-all"
                  >
                    <Instagram className="w-4 h-4 text-lumica-500" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
