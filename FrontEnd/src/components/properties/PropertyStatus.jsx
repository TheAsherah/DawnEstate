"use client";

import Link from "next/link";
import { useSelector } from "react-redux";
import { translations } from "@/i18n/translations";
import {
  STATUS_LABEL_KEYS,
  isPropertyAvailable,
} from "@/utils/propertyStatus";

function useT() {
  const language = useSelector((state) => state.lang?.language) || "en";
  const t = (key) =>
    translations[language]?.[key] || translations.en?.[key] || key;
  return { t, language };
}

const PILL_COLORS = {
  reserved: "bg-amber-600",
  sold: "bg-red-700",
  rented: "bg-red-700",
  unavailable: "bg-zinc-600",
};

/** Dimmed cover with a centered stamp, placed inside a `relative` image box. */
export function PropertyStatusOverlay({ status }) {
  const { t } = useT();
  if (isPropertyAvailable(status)) return null;

  return (
    <div className="absolute inset-0 z-[5] flex items-center justify-center bg-black/55 pointer-events-none">
      <span className="border-2 border-white/90 text-white px-8 py-3 text-xs md:text-sm tracking-[0.5em] uppercase font-bold -rotate-6 backdrop-blur-sm">
        {t(STATUS_LABEL_KEYS[status] || "statusUnavailable")}
      </span>
    </div>
  );
}

/** Small colored pill, used next to the title / category on detail pages. */
export function PropertyStatusPill({ status }) {
  const { t } = useT();
  if (isPropertyAvailable(status)) return null;

  return (
    <span
      className={`inline-flex items-center px-5 py-2 text-[10px] tracking-[0.35em] uppercase font-bold text-white ${
        PILL_COLORS[status] || "bg-zinc-600"
      }`}
    >
      {t(STATUS_LABEL_KEYS[status] || "statusUnavailable")}
    </span>
  );
}

/** Replaces the WhatsApp / viewing buttons when the property can't be booked. */
export function PropertyUnavailableNotice({ status }) {
  const { t } = useT();
  if (isPropertyAvailable(status)) return null;

  return (
    <div className="space-y-5 pt-8 text-center">
      <span
        className={`inline-flex items-center px-6 py-2 text-[10px] tracking-[0.4em] uppercase font-bold text-white ${
          PILL_COLORS[status] || "bg-zinc-600"
        }`}
      >
        {t(STATUS_LABEL_KEYS[status] || "statusUnavailable")}
      </span>
      <h3 className="text-xl font-serif">{t("propertyUnavailableTitle")}</h3>
      <p className="text-xs text-muted-foreground leading-relaxed">
        {t("propertyUnavailableDesc")}
      </p>
      <Link
        href="/properties"
        className="block w-full bg-warm-brown text-white py-4 text-[10px] tracking-[0.4em] uppercase font-bold hover:bg-warm-brown/90 transition-all"
      >
        {t("browseAvailableProperties")}
      </Link>
    </div>
  );
}
