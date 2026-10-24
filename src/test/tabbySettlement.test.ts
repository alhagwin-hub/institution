import { beforeEach, describe, expect, it, vi } from "vitest";
import { settleTabbyPayment } from "../../supabase/functions/_shared/tabbySettlement";
vi.mock("../../supabase/functions/_shared/tabbyCapture.ts", () => ({ captureTabbyPayment: vi.fn() }));
import { captureTabbyPayment } from "../../supabase/functions/_shared/tabbyCapture";

function fixture(status = "pending", expected: number | null = 249600) {
  const update = vi.fn();
  const query: any = { select: () => query, eq: () => query,
    maybeSingle: async () => ({ data: { id: "order", tabby_payment_id: "payment", expected_amount_cents: expected, payment_status: status } }),
    update: (value: unknown) => { update(value); return query; } };
  return { db: { from: () => query }, update };
}
const payment = { id: "payment", order: { reference_id: "order" }, amount: "2496.00", currency: "SAR", status: "AUTHORIZED" };
describe("verified Tabby settlement", () => {
  beforeEach(() => vi.clearAllMocks());
  it("capture failure keeps enrollment unpaid", async () => {
    vi.mocked(captureTabbyPayment).mockResolvedValue({ ok: false });
    const f = fixture();
    const result = await settleTabbyPayment(f.db, payment, "payment", "test");
    expect(result.payment_status).toBe("pending");
    expect(f.update.mock.calls[0][0]).not.toHaveProperty("paid_amount");
  });
  it("successful capture stores actual 2496 SAR receipt", async () => {
    vi.mocked(captureTabbyPayment).mockResolvedValue({ ok: true });
    const f = fixture();
    await settleTabbyPayment(f.db, payment, "payment", "test");
    expect(f.update.mock.calls[0][0]).toMatchObject({payment_status:"paid",paid_amount:"2496.00"});
  });
  it("96 SAR underpayment cannot be captured or marked paid", async () => {
    const f = fixture();
    await expect(settleTabbyPayment(f.db, {...payment,amount:"96"}, "payment", "test")).rejects.toThrow();
    expect(captureTabbyPayment).not.toHaveBeenCalled();
    expect(f.update).not.toHaveBeenCalled();
  });
  it("unmatched payment cannot update another enrollment", async () => {
    const f = fixture();
    await expect(settleTabbyPayment(f.db, payment, "other", "test")).rejects.toThrow();
    expect(f.update).not.toHaveBeenCalled();
  });
  it("legacy unsnapshotted charges require review rather than invented prices", async () => {
    const f = fixture("pending", null);
    await expect(settleTabbyPayment(f.db, payment, "payment", "test")).rejects.toThrow();
    expect(f.update).not.toHaveBeenCalled();
  });
  it("delayed failures cannot undo settled receipts", async () => {
    const f = fixture("paid");
    const result = await settleTabbyPayment(f.db, {...payment,status:"REJECTED"}, "payment", "test");
    expect(result.payment_status).toBe("paid");
    expect(f.update).not.toHaveBeenCalled();
  });
});