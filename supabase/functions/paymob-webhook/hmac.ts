export const PAYMOB_HMAC_FIELDS = [
  "amount_cents",
  "created_at",
  "currency",
  "error_occured",
  "has_parent_transaction",
  "id",
  "integration_id",
  "is_3d_secure",
  "is_auth",
  "is_capture",
  "is_refunded",
  "is_standalone_payment",
  "is_voided",
  "order.id",
  "owner",
  "pending",
  "source_data.pan",
  "source_data.sub_type",
  "source_data.type",
  "success",
] as const;

type PaymobObject = Record<string, unknown>;

function nestedValue(source: PaymobObject, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => {
    if (!value || typeof value !== "object") return "";
    return (value as PaymobObject)[key];
  }, source);
}

export function canonicalPaymobPayload(object: PaymobObject): string {
  return PAYMOB_HMAC_FIELDS.map((field) => String(nestedValue(object, field) ?? "")).join("");
}

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(left: string, right: string): boolean {
  const a = left.toLowerCase();
  const b = right.toLowerCase();
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) {
    difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return difference === 0;
}

export async function verifyPaymobHmac(
  object: PaymobObject,
  receivedHmac: string,
  secret: string,
): Promise<boolean> {
  if (!receivedHmac || !secret || !/^[a-f\d]{128}$/i.test(receivedHmac)) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(canonicalPaymobPayload(object)),
  );
  return constantTimeEqual(toHex(signature), receivedHmac);
}