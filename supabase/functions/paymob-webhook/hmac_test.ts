import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { canonicalPaymobPayload, verifyPaymobHmac } from "./hmac.ts";

const sample = {
  amount_cents: 249600,
  created_at: "2026-09-20T17:20:00.000000",
  currency: "SAR",
  error_occured: false,
  has_parent_transaction: false,
  id: 123456,
  integration_id: 789,
  is_3d_secure: true,
  is_auth: false,
  is_capture: false,
  is_refunded: false,
  is_standalone_payment: true,
  is_voided: false,
  order: { id: 555, merchant_order_id: "11111111-1111-4111-8111-111111111111" },
  owner: 42,
  pending: false,
  source_data: { pan: "2346", sub_type: "MasterCard", type: "card" },
  success: true,
};

Deno.test("canonical Paymob payload follows the documented field order", () => {
  assertEquals(
    canonicalPaymobPayload(sample),
    "2496002026-09-20T17:20:00.000000SARfalsefalse123456789truefalsefalsefalsetruefalse55542false2346MasterCardcardtrue",
  );
});

Deno.test("Paymob HMAC accepts the correct SHA-512 signature only", async () => {
  const secret = "test-hmac-secret";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const raw = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(canonicalPaymobPayload(sample)),
  );
  const signature = Array.from(new Uint8Array(raw), (byte) => byte.toString(16).padStart(2, "0")).join("");
  assertEquals(await verifyPaymobHmac(sample, signature, secret), true);
  assertEquals(await verifyPaymobHmac(sample, "0".repeat(128), secret), false);
});