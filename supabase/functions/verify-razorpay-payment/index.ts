import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
  return Array.from(sig).map(b => b.toString(16).padStart(2, "0")).join("");
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return reply({ error: "Sign in required" }, 401);
  const url = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!, service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const keyId = Deno.env.get("RAZORPAY_KEY_ID");
  const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!keyId || !keySecret) return reply({ error: "Payment verification is not configured" }, 503);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return reply({ error: "Invalid session" }, 401);
  let body: { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string };
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON" }, 400); }
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = body;
  if (!orderId || !paymentId || !signature) return reply({ error: "Missing payment verification fields" }, 400);
  const expected = await hmacHex(keySecret, orderId + "|" + paymentId);
  const a = new TextEncoder().encode(expected), b = new TextEncoder().encode(signature);
  if (a.length !== b.length) return reply({ error: "Invalid payment signature" }, 400);
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  if (diff !== 0) return reply({ error: "Invalid payment signature" }, 400);
  const admin = createClient(url, service);
  const { data: order, error: orderError } = await admin.from("payment_orders").select("*").eq("provider_order_id", orderId).eq("user_id", user.id).single();
  if (orderError || !order) return reply({ error: "Payment order not found for this account" }, 404);
  if (order.status === "paid") {
    if (order.provider_payment_id !== paymentId) {
      return reply({ error: "This order was already paid with a different payment reference" }, 409);
    }
    // A prior request may have recorded the payment but failed to create the
    // membership row. Continue below to repair that state idempotently.
  }
  const paymentResponse = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(paymentId), {
    headers: { "Authorization": "Basic " + btoa(keyId + ":" + keySecret) }
  });
  const payment = await paymentResponse.json();
  if (!paymentResponse.ok || payment.order_id !== orderId || payment.amount !== order.amount_paise || payment.currency !== order.currency || !["authorized", "captured"].includes(payment.status)) {
    return reply({ error: "Payment details could not be verified" }, 400);
  }
  if (payment.status === "authorized") {
    const capture = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(paymentId) + "/capture", {
      method: "POST", headers: { "Authorization": "Basic " + btoa(keyId + ":" + keySecret), "Content-Type": "application/json" },
      body: JSON.stringify({ amount: order.amount_paise, currency: order.currency })
    });
    if (!capture.ok) return reply({ error: "Payment authorization succeeded but capture is pending. Contact support before retrying." }, 409);
  }
  const { data: updated, error: updateError } = await admin.from("payment_orders")
    .update({ status: "paid", provider_payment_id: paymentId, paid_at: new Date().toISOString() })
    .eq("id", order.id).eq("status", "created").select("id").maybeSingle();
  if (updateError) return reply({ error: "Payment verified but membership update needs support review" }, 500);
  if (!updated) {
    const { data: latest } = await admin.from("payment_orders").select("status,provider_payment_id").eq("id", order.id).single();
    if (latest?.status === "paid" && latest.provider_payment_id === paymentId) {
      // Another concurrent verification request already recorded this same payment.
    } else {
      return reply({ error: "Payment was verified but order status changed; support review is required" }, 409);
    }
  }
  const { data: plan, error: planError } = await admin.from("membership_plans")
    .select("duration_days").eq("code", order.plan_code).single();
  if (planError || !plan) return reply({ error: "Payment received; membership activation needs support review" }, 202);
  const start = new Date();
  const end = new Date(start.getTime() + plan.duration_days * 86400000);
  const { error: membershipError } = await admin.from("memberships").upsert({
    user_id: user.id, plan_code: order.plan_code, payment_order_id: order.id,
    starts_at: start.toISOString(), ends_at: end.toISOString(), status: "active"
  }, { onConflict: "payment_order_id", ignoreDuplicates: true });
  if (membershipError) return reply({ error: "Payment received; membership activation is under review" }, 202);
  return reply({ verified: true, status: "paid" });
});
