import { discountFor, priceFor } from "./pricing.js";

const course = { id: "excel-profesional", matricula: 30000, cuota: 45000, durationMonths: 3 };
const offers = {
  courses: [{ id: "excel-profesional", discount: 20 }],
  group: { value: "10% OFF" },
};

describe("discountFor", () => {
  it("applies the course offer only when the promo is requested", () => {
    expect(discountFor(course, offers, "oferta")).toBe(20);
    expect(discountFor(course, offers)).toBe(0);
  });

  it("gives no offer discount to a course without a promotion", () => {
    expect(discountFor({ ...course, id: "otro" }, offers, "oferta")).toBe(0);
  });

  it("reads the group discount from the visible value, 10 by default", () => {
    expect(discountFor(course, { group: { value: "15% OFF" } }, "grupo3")).toBe(15);
    expect(discountFor(course, {}, "grupo3")).toBe(10);
  });

  it("clamps high discounts to 90 so a price never reaches zero", () => {
    const high = { courses: [{ id: course.id, discount: 100 }], group: { value: "150%" } };
    expect(discountFor(course, high, "oferta")).toBe(90);
    expect(discountFor(course, high, "grupo3")).toBe(90);
    expect(priceFor(course, discountFor(course, high, "oferta")).monthly).toBeGreaterThan(0);
  });

  it("clamps negative and NaN offer discounts to 0", () => {
    const bad = (discount: number | string) => ({ courses: [{ id: course.id, discount }] });
    expect(discountFor(course, bad(-5), "oferta")).toBe(0);
    expect(discountFor(course, bad(Number.NaN), "oferta")).toBe(0);
    expect(discountFor(course, bad("abc"), "oferta")).toBe(0);
  });

  it("reads decimals with dot or comma and rounds to an integer", () => {
    expect(discountFor(course, { group: { value: "10%" } }, "grupo3")).toBe(10);
    expect(discountFor(course, { group: { value: "2.5%" } }, "grupo3")).toBe(3);
    expect(discountFor(course, { group: { value: "2,5" } }, "grupo3")).toBe(3);
  });

  it("keeps an explicit 0 group discount", () => {
    expect(discountFor(course, { group: { value: "0" } }, "grupo3")).toBe(0);
    expect(discountFor(course, { group: { value: "0% OFF" } }, "grupo3")).toBe(0);
  });

  it("defaults the group discount to 10 when missing or unparseable", () => {
    expect(discountFor(course, { group: {} }, "grupo3")).toBe(10);
    expect(discountFor(course, { group: { value: "sin descuento" } }, "grupo3")).toBe(10);
  });

  it("gives 0 when the offer discount is missing", () => {
    expect(discountFor(course, { courses: [{ id: course.id }] }, "oferta")).toBe(0);
    expect(discountFor(course, undefined, "oferta")).toBe(0);
  });
});

describe("priceFor", () => {
  it("rounds the monthly fee to thousands and charges enrollment plus first month", () => {
    expect(priceFor(course, 20)).toEqual({
      discount: 20,
      monthly: 36000,
      initialPayment: 66000,
      total: 138000,
    });
  });
});
