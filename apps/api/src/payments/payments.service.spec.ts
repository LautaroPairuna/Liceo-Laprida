import type { PrismaService } from "../database/prisma.service.js";
import type { GatewayOrder, PaymentGateway } from "./payment-gateway.js";
import { PaymentsService } from "./payments.service.js";

vi.mock("../config/env.js", () => ({ env: {} }));

const order: GatewayOrder = {
  id: "ORD01",
  status: "processed",
  statusDetail: "accredited",
  reference: "enr_1",
  totalAmount: 66000,
  paidAmount: 66000,
};

function setup(
  enrollment: { id: string; amount: number; payment: string; access?: string } | null,
  updated = 1,
  gatewayOrder: GatewayOrder = order,
) {
  const prisma = {
    enrollment: {
      findFirst: vi.fn().mockResolvedValue(enrollment),
      updateMany: vi.fn().mockResolvedValue({ count: updated }),
    },
  };
  const gateway = {
    configured: true,
    getOrder: vi.fn().mockResolvedValue(gatewayOrder),
    createCheckout: vi.fn(),
  };
  const queue = { add: vi.fn() };
  const service = new PaymentsService(
    prisma as unknown as PrismaService,
    gateway as PaymentGateway,
    queue as never,
  );
  return { service, prisma, queue };
}

describe("PaymentsService.applyOrder", () => {
  it("approves the enrollment and queues the platform access once", async () => {
    const { service, prisma, queue } = setup({ id: "enr_1", amount: 66000, payment: "pendiente" });

    await service.applyOrder("ORD01");

    expect(prisma.enrollment.updateMany).toHaveBeenCalledWith({
      where: { id: "enr_1", payment: { not: "aprobado" } },
      data: expect.objectContaining({
        payment: "aprobado",
        mpOrderId: "ORD01",
        access: "pendiente",
      }),
    });
    expect(queue.add).toHaveBeenCalledWith(
      "grant",
      { enrollmentId: "enr_1" },
      { jobId: "access-enr_1" },
    );
  });

  it("marks an approved enrollment as rejected when the order is refunded later", async () => {
    const { service, prisma, queue } = setup(
      { id: "enr_1", amount: 66000, payment: "aprobado" },
      1,
      { ...order, status: "refunded", statusDetail: "refunded" },
    );

    await service.applyOrder("ORD01");

    expect(prisma.enrollment.updateMany).toHaveBeenCalledWith({
      where: { id: "enr_1", payment: "aprobado" },
      data: { payment: "rechazado", mpStatus: "refunded/refunded" },
    });
    expect(queue.add).not.toHaveBeenCalled();
  });

  it("does nothing when the enrollment was already approved", async () => {
    const { service, prisma, queue } = setup({ id: "enr_1", amount: 66000, payment: "aprobado" });

    await service.applyOrder("ORD01");

    expect(prisma.enrollment.updateMany).not.toHaveBeenCalled();
    expect(queue.add).not.toHaveBeenCalled();
  });

  it("re-queues the access on retry when the first enqueue failed after approving", async () => {
    const first = setup({ id: "enr_1", amount: 66000, payment: "pendiente" });
    first.queue.add.mockRejectedValueOnce(new Error("redis down"));

    await expect(first.service.applyOrder("ORD01")).rejects.toThrow("redis down");

    const retry = setup({ id: "enr_1", amount: 66000, payment: "aprobado", access: "pendiente" });
    await retry.service.applyOrder("ORD01");

    expect(retry.prisma.enrollment.updateMany).not.toHaveBeenCalled();
    expect(retry.queue.add).toHaveBeenCalledWith(
      "grant",
      { enrollmentId: "enr_1" },
      { jobId: "access-enr_1" },
    );
  });

  it("does not re-queue access for an approved enrollment whose access is already granted", async () => {
    const { service, queue } = setup({
      id: "enr_1",
      amount: 66000,
      payment: "aprobado",
      access: "otorgado",
    });

    await service.applyOrder("ORD01");

    expect(queue.add).not.toHaveBeenCalled();
  });

  it("does not queue access when a concurrent job already approved it", async () => {
    const { service, queue } = setup({ id: "enr_1", amount: 66000, payment: "pendiente" }, 0);

    await service.applyOrder("ORD01");

    expect(queue.add).not.toHaveBeenCalled();
  });

  it("keeps the payment pending and queues nothing when the amount differs", async () => {
    const { service, prisma, queue } = setup({ id: "enr_1", amount: 99000, payment: "pendiente" });

    await service.applyOrder("ORD01");

    expect(prisma.enrollment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ payment: "pendiente" }) }),
    );
    expect(queue.add).not.toHaveBeenCalled();
  });

  it("ignores orders without a matching enrollment", async () => {
    const { service, prisma } = setup(null);

    await service.applyOrder("ORD01");

    expect(prisma.enrollment.updateMany).not.toHaveBeenCalled();
  });
});
