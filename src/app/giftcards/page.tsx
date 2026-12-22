import { Suspense } from "react";
import type { Metadata } from "next";
import { GiftcardBuilder } from "@/components/GiftcardBuilder";

export const metadata: Metadata = {
  title: "Giftcards — Regala Lumica Beauty en Ovalle",
  description:
    "Regala una experiencia de belleza en Lumica Beauty Ovalle: lifting de pestañas, laminado de cejas o esmaltado permanente. Personaliza tu giftcard digital.",
  alternates: { canonical: "/giftcards" },
};

export default function GiftcardsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-ink-muted">
          Cargando diseñador de giftcard...
        </div>
      }
    >
      <GiftcardBuilder />
    </Suspense>
  );
}
