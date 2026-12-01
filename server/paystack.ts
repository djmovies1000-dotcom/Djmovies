import crypto from "node:crypto";

const PAYSTACK_API = "https://api.paystack.co";

export type PaystackCharge = {
  status: boolean;
  message: string;
  data?: {
    reference?: string;
    status?: string;
    display_text?: string;
    gateway_response?: string;
  };
};

export type PaystackVerification = {
  status: boolean;
  message: string;
  data?: {
    id?: number;
    status?: string;
    reference?: string;
    amount?: number;
    currency?: string;
    channel?: string;
    gateway_response?: string;
    paid_at?: string | null;
    customer?: { email?: string | null; phone?: string | null };
  };
};

export type PaystackRefund = {
  status: boolean;
  message: string;
  data?: {
    status?: string;
    amount?: number;
    reference?: string;
    transaction?: { reference?: string };
  };
};

export type PaystackBalance = {
  status: boolean;
  message: string;
  data?: Array<{ currency?: string; balance?: number }>;
};

export const paystackConfigured = () => Boolean(process.env.PAYSTACK_SECRET_KEY?.trim());

function secret() {
  const value = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!value) throw new Error("Paystack is not configured");
  return value;
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(`${PAYSTACK_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secret()}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const body = (await response.json()) as T;
  const message = body && typeof body === "object" && typeof (body as { message?: unknown }).message === "string" ? String((body as unknown as { message: string }).message) : "Paystack request failed";
  if (!response.ok || (body && typeof body === "object" && (body as { status?: unknown }).status === false)) throw new Error(`Paystack rejected the request: ${message}`);
  return body;
}

export function normalizeKenyanPhone(value: string) {
  const digits = value.replace(/[^0-9+]/g, "");
  if (digits.startsWith("+254")) return digits;
  if (digits.startsWith("254")) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+254${digits.slice(1)}`;
  throw new Error("Enter a valid Kenyan M-PESA number");
}

export function generatedEmail(phone: string) {
  const digest = crypto.createHash("sha256").update(phone).digest("hex").slice(0, 24);
  return `mpesa-${digest}@djmovies.com`;
}

export async function createMpesaCharge(input: { amountCents: number; phone: string; email?: string | null; reference: string; metadata: Record<string, unknown> }) {
  return request<PaystackCharge>("/charge", {
    method: "POST",
    body: JSON.stringify({
      amount: input.amountCents,
      currency: "KES",
      email: input.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) ? input.email : generatedEmail(input.phone),
      reference: input.reference,
      mobile_money: { phone: normalizeKenyanPhone(input.phone), provider: "mpesa" },
      metadata: input.metadata,
    }),
  });
}

export async function verifyTransaction(reference: string) {
  return request<PaystackVerification>(`/transaction/verify/${encodeURIComponent(reference)}`, { method: "GET" });
}

export async function createRefund(input: { transaction: string; amountCents?: number; reference: string; customerNote: string; merchantNote: string }) {
  return request<PaystackRefund>("/refund", {
    method: "POST",
    body: JSON.stringify({
      transaction: input.transaction,
      ...(input.amountCents ? { amount: input.amountCents } : {}),
      reference: input.reference,
      customer_note: input.customerNote,
      merchant_note: input.merchantNote,
    }),
  });
}

export async function getPaystackBalance() {
  return request<PaystackBalance>("/balance", { method: "GET" });
}

export function verifyLegacyWebhookSignature(rawBody: Buffer, signature: string | undefined) {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key || !signature || !/^[0-9a-f]{128}$/i.test(signature)) return false;
  const expected = crypto.createHmac("sha512", key).update(rawBody).digest();
  const actual = Buffer.from(signature, "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}
