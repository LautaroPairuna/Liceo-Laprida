import type { Course, SiteContent } from "./types";

export type Promo = "oferta" | "grupo3";

const MAX_DISCOUNT = 90;

/** First number in the value, accepting "," or "." as decimal separator (same as the API). */
function parseNumber(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  const match = String(value ?? "")
    .replace(",", ".")
    .match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : undefined;
}

function clampDiscount(value: number) {
  return Math.min(MAX_DISCOUNT, Math.max(0, Math.round(value)));
}

export function discountFor(course: Course, offers: SiteContent["offers"], promo?: Promo) {
  if (promo === "grupo3") return clampDiscount(parseNumber(offers?.group?.value) ?? 10);
  if (promo === "oferta") {
    const offer = offers?.courses?.find((item) => item.id === course.id);
    return clampDiscount(parseNumber(offer?.discount) ?? 0);
  }
  return 0;
}

export function priceFor(course: Course, discount: number) {
  const monthly = Math.round((course.cuota * (100 - discount)) / 100 / 1000) * 1000;
  return {
    discount,
    monthly,
    initialPayment: course.matricula + monthly,
    total: course.matricula + monthly * course.durationMonths,
  };
}
