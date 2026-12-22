import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://lumicabeauty.cl";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/servicios", "/giftcards", "/ubicacion", "/preguntas-frecuentes"],
        disallow: ["/admin", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
