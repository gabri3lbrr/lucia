import type { Metadata } from "next";
import "./globals.css";
import { NEGOCIO_LUMICA, SERVICIOS_LUMICA } from "@/lib/data";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://lumicabeauty.cl";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Lifting de Pestañas, Cejas y Manicure en Ovalle | Lumica Beauty",
    template: "%s | Lumica Beauty Ovalle",
  },
  description:
    "Estudio de belleza en Ovalle especializado en Lifting de pestañas (Técnica Coreana), diseño y laminado de cejas y esmaltado permanente. Reserva tu hora online 24/7.",
  keywords: [
    "lifting de pestañas Ovalle",
    "lifting pestañas técnica coreana Ovalle",
    "laminado de cejas Ovalle",
    "diseño de cejas Ovalle",
    "esmaltado permanente Ovalle",
    "manicure Ovalle",
    "salón de belleza Ovalle",
    "Lumica Beauty Ovalle",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_CL",
    url: SITE_URL,
    siteName: "Lumica Beauty",
    title: "Lumica Beauty — Lifting de Pestañas, Cejas y Manicure en Ovalle",
    description:
      "Reserva tu hora online 24/7 en Ovalle. Precios claros, disponibilidad real y confirmación por WhatsApp.",
    images: [
      {
        url: "/images/lucia-studio.jpg",
        width: 1200,
        height: 630,
        alt: "Lumica Beauty — Salón de Belleza en Ovalle",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Lumica Beauty — Salón de Belleza en Ovalle",
    description: "Lifting de pestañas, diseño y laminado de cejas, esmaltado permanente. Reserva online.",
    images: ["/images/lucia-studio.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // JSON-LD BeautySalon (Fase 5: SEO estructurado en HTML estático)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: NEGOCIO_LUMICA.nombre,
    description:
      "Estudio de belleza especializado en Lifting de pestañas, diseño y laminado de cejas, manicure y esmaltado permanente en Ovalle.",
    url: SITE_URL,
    telephone: NEGOCIO_LUMICA.telefonoDisplay,
    email: NEGOCIO_LUMICA.correo,
    priceRange: "$10.000 - $58.000 CLP",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Miguel Aguirre #373",
      addressLocality: "Ovalle",
      addressRegion: "Coquimbo",
      postalCode: "1840603",
      addressCountry: "CL",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: -30.6018,
      longitude: -71.201,
    },
    areaServed: {
      "@type": "City",
      name: "Ovalle",
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Servicios de Belleza en Ovalle",
      itemListElement: SERVICIOS_LUMICA.map((s) => ({
        "@type": "Offer",
        priceCurrency: "CLP",
        price: s.precio,
        itemOffered: {
          "@type": "Service",
          name: s.nombre,
          description: s.descripcionCorta,
        },
      })),
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "08:30",
        closes: "20:00",
      },
    ],
  };

  return (
    <html lang="es-CL">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans text-ink bg-[#FAFAFC] antialiased selection:bg-lumica-200 selection:text-lumica-900">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
