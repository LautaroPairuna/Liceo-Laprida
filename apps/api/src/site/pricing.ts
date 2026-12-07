export type Promo = "oferta" | "grupo3";

export type OffersContent = {
  courses?: { id: string; discount?: number | string }[];
  group?: { value?: string };
};

export type PricedCourse = {
  id: string;
  matricula: number;
  cuota: number;
  durationMonths: number;
};

const MAX_DISCOUNT = 90;

/** First number in the value, accepting "," or "." as decimal separator. */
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

export function discountFor(
  course: PricedCourse,
  offers: OffersContent | undefined,
  promo?: Promo,
) {
  if (promo === "grupo3") return clampDiscount(parseNumber(offers?.group?.value) ?? 10);
  if (promo === "oferta") {
    const offer = offers?.courses?.find((item) => item.id === course.id);
    return clampDiscount(parseNumber(offer?.discount) ?? 0);
  }
  return 0;
}

export function priceFor(course: PricedCourse, discount: number) {
  const monthly = Math.round((course.cuota * (100 - discount)) / 100 / 1000) * 1000;
  return {
    discount,
    monthly,
    initialPayment: course.matricula + monthly,
    total: course.matricula + monthly * course.durationMonths,
  };
}
