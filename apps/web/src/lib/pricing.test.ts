import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { discountFor, priceFor } from "./pricing.ts";
import type { Course, SiteContent } from "./types.ts";

const course = {
  id: "excel-profesional",
  matricula: 30000,
  cuota: 45000,
  durationMonths: 3,
} as Course;
const offers = {
  courses: [{ id: "excel-profesional", discount: 20 }],
  group: { value: "10% OFF" },
} as SiteContent["offers"];
const withOffers = (value: unknown) => value as SiteContent["offers"];

describe("discountFor", () => {
  it("applies the course offer only when the promo is requested", () => {
    assert.equal(discountFor(course, offers, "oferta"), 20);
    assert.equal(discountFor(course, offers), 0);
  });

  it("gives no offer discount to a course without a promotion", () => {
    assert.equal(discountFor({ ...course, id: "otro" }, offers, "oferta"), 0);
  });

  it("reads the group discount from the visible value, 10 by default", () => {
    assert.equal(discountFor(course, withOffers({ group: { value: "15% OFF" } }), "grupo3"), 15);
    assert.equal(discountFor(course, withOffers({}), "grupo3"), 10);
  });

  it("clamps high discounts to 90", () => {
    const high = withOffers({
      courses: [{ id: course.id, discount: 100 }],
      group: { value: "150%" },
    });
    assert.equal(discountFor(course, high, "oferta"), 90);
    assert.equal(discountFor(course, high, "grupo3"), 90);
  });

  it("clamps negative and NaN offer discounts to 0", () => {
    const bad = (discount: unknown) => withOffers({ courses: [{ id: course.id, discount }] });
    assert.equal(discountFor(course, bad(-5), "oferta"), 0);
    assert.equal(discountFor(course, bad(Number.NaN), "oferta"), 0);
    assert.equal(discountFor(course, bad("abc"), "oferta"), 0);
  });

  it("reads decimals with dot or comma and rounds to an integer", () => {
    const group = (value: string) => withOffers({ group: { value } });
    assert.equal(discountFor(course, group("10%"), "grupo3"), 10);
    assert.equal(discountFor(course, group("2.5%"), "grupo3"), 3);
    assert.equal(discountFor(course, group("2,5"), "grupo3"), 3);
  });

  it("keeps an explicit 0 group discount", () => {
    const group = (value: string) => withOffers({ group: { value } });
    assert.equal(discountFor(course, group("0"), "grupo3"), 0);
    assert.equal(discountFor(course, group("0% OFF"), "grupo3"), 0);
  });

  it("defaults the group discount to 10 when missing or unparseable", () => {
    assert.equal(discountFor(course, withOffers({ group: {} }), "grupo3"), 10);
    assert.equal(
      discountFor(course, withOffers({ group: { value: "sin descuento" } }), "grupo3"),
      10,
    );
  });

  it("gives 0 when the offer discount is missing", () => {
    assert.equal(discountFor(course, withOffers({ courses: [{ id: course.id }] }), "oferta"), 0);
    assert.equal(discountFor(course, undefined as never, "oferta"), 0);
  });
});

describe("priceFor", () => {
  it("rounds the monthly fee to thousands", () => {
    assert.deepEqual(priceFor(course, 20), {
      discount: 20,
      monthly: 36000,
      initialPayment: 66000,
      total: 138000,
    });
  });
});
