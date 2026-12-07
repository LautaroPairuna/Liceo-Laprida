import { env } from "../config/env.js";
import type { PrismaService } from "../database/prisma.service.js";
import type { SiteService } from "../site/site.service.js";
import { CheckoutService } from "./checkout.service.js";
import type { PaymentGateway } from "./payment-gateway.js";

vi.mock("../config/env.js", () => ({
  env: { PUBLIC_SITE_URL: "https://sitio.test", SITE_BRAND: "laprida" as string | undefined },
}));

const course = {
  id: "oratoria",
  title: "Oratoria",
  formats: ["presencial"],
  matricula: 30000,
  cuota: 45000,
  durationMonths: 3,
};

const input = {
  courseId: "oratoria",
  modality: "presencial" as const,
  name: "Ana Pérez",
  dni: "30111222",
  email: "ana@example.com",
  phone: "2645551234",
  shift: "Tarde" as const,
};

function setup(createCheckout: PaymentGateway["createCheckout"], offered = course) {
  const prisma = {
    enrollment: {
      create: vi.fn().mockResolvedValue({ id: "enr_1" }),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({}),
      findUnique: vi.fn().mockResolvedValue({
        name: "Ana Pérez",
        email: "ana@example.com",
        courseTitle: "Oratoria",
        code: "RL-111222",
        amount: 75000,
        payment: "aprobado",
      }),
    },
  };
  const site = {
    course: vi.fn().mockResolvedValue(offered),
    content: vi.fn().mockResolvedValue({ offers: {} }),
  };
  const gateway = { configured: true, createCheckout, getOrder: vi.fn() };
  const service = new CheckoutService(
    prisma as unknown as PrismaService,
    site as unknown as SiteService,
    gateway as PaymentGateway,
  );
  return { service, prisma, site, createCheckout };
}

describe("CheckoutService.start", () => {
  beforeEach(() => {
    env.SITE_BRAND = "laprida";
  });

  it("charges the price computed on the server and stores the Mercado Pago order", async () => {
    const createCheckout = vi
      .fn()
      .mockResolvedValue({ orderId: "ORD01", checkoutUrl: "https://mp.test/pay" });
    const { service, prisma } = setup(createCheckout);

    const result = await service.start(input);

    expect(result).toEqual({ id: "enr_1", checkoutUrl: "https://mp.test/pay" });
    expect(createCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        reference: "enr_1",
        amount: 75000,
        returnUrl: "https://sitio.test/inscripcion/resultado?id=enr_1",
      }),
    );
    expect(prisma.enrollment.update).toHaveBeenCalledWith({
      where: { id: "enr_1" },
      data: { mpOrderId: "ORD01" },
    });
  });

  it("charges with the offers of this deployment's brand, the ones the site shows", async () => {
    const createCheckout = vi
      .fn()
      .mockResolvedValue({ orderId: "ORD01", checkoutUrl: "https://mp.test/pay" });
    env.SITE_BRAND = "cima";
    const { service, prisma, site } = setup(createCheckout, {
      ...course,
      formats: ["presencial", "virtual"],
    });
    site.content.mockImplementation(async (brand?: string) =>
      brand === "cima"
        ? { offers: { courses: [{ id: "oratoria", discount: 20 }] } }
        : { offers: {} },
    );

    await service.start({ ...input, modality: "virtual", promo: "oferta" });

    expect(site.content).toHaveBeenCalledWith("cima");
    expect(createCheckout).toHaveBeenCalledWith(expect.objectContaining({ amount: 66000 }));
    expect(prisma.enrollment.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ amount: 66000 }) }),
    );
  });

  it("removes the enrollment when Mercado Pago cannot create the order", async () => {
    const { service, prisma } = setup(vi.fn().mockRejectedValue(new Error("MP caído")));

    await expect(service.start(input)).rejects.toThrow("MP caído");
    expect(prisma.enrollment.delete).toHaveBeenCalledWith({ where: { id: "enr_1" } });
    expect(prisma.enrollment.update).not.toHaveBeenCalled();
  });
});

describe("CheckoutService.start modality vs. brand", () => {
  const multi = { ...course, formats: ["presencial", "hibrido", "virtual"] };
  const message = "Esa modalidad no se ofrece en este sitio.";

  it("rejects a modality the deploy's brand does not offer (laprida is in person only)", async () => {
    env.SITE_BRAND = "laprida";
    const { service, prisma, createCheckout } = setup(vi.fn(), multi);

    await expect(service.start({ ...input, modality: "virtual" })).rejects.toThrow(message);
    expect(prisma.enrollment.create).not.toHaveBeenCalled();
    expect(createCheckout).not.toHaveBeenCalled();
  });

  it("rejects in-person for cima, which is digital only", async () => {
    env.SITE_BRAND = "cima";
    const { service, prisma, createCheckout } = setup(vi.fn(), multi);

    await expect(service.start({ ...input, modality: "presencial" })).rejects.toThrow(message);
    expect(prisma.enrollment.create).not.toHaveBeenCalled();
    expect(createCheckout).not.toHaveBeenCalled();
  });

  it("accepts any modality the course offers on the combined site", async () => {
    env.SITE_BRAND = undefined;
    const createCheckout = vi
      .fn()
      .mockResolvedValue({ orderId: "ORD01", checkoutUrl: "https://mp.test/pay" });
    const { service } = setup(createCheckout, multi);

    await expect(service.start({ ...input, modality: "virtual" })).resolves.toEqual({
      id: "enr_1",
      checkoutUrl: "https://mp.test/pay",
    });
  });

  it("still rejects a modality the course itself does not offer", async () => {
    env.SITE_BRAND = "cima";
    const { service, prisma } = setup(vi.fn(), { ...course, formats: ["virtual"] });

    await expect(service.start({ ...input, modality: "hibrido" })).rejects.toThrow(
      "Ese curso no se ofrece en esa modalidad.",
    );
    expect(prisma.enrollment.create).not.toHaveBeenCalled();
  });
});

describe("CheckoutService.status", () => {
  it("shows the buyer only what the result page needs, without the email", async () => {
    const { service } = setup(vi.fn());

    expect(await service.status("enr_1")).toEqual({
      firstName: "Ana",
      course: "Oratoria",
      code: "RL-111222",
      amount: 75000,
      payment: "aprobado",
    });
  });
});
