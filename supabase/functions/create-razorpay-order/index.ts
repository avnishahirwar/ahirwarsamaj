import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const keyId = Deno.env.get("RAZORPAY_KEY_ID");
  const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!keyId || !keySecret) return reply({ error: "Payment provider is not configured. No payment was created." }, 503);
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return reply({ error: "Sign in required" }, 401);
  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return reply({ error: "Invalid session" }, 401);
  let body: { planCode?: string };
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON" }, 400); }
  const planCode = body.planCode;
  if (!["silver", "gold", "platinum"].includes(planCode ?? "")) return reply({ error: "Invalid membership plan" }, 400);
  const admin = createClient(supabaseUrl, serviceKey);
  const { data: plan, error: planError } = await admin.from("membership_plans").select("code,amount_paise,name").eq("code", planCode).eq("active", true).single();
  if (planError || !plan || plan.amount_paise <= 0) return reply({ error: "Membership plan unavailable" }, 404);
  const receipt = crypto.randomUUID();
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Authorization": "Basic " + btoa(keyId + ":" + keySecret), "Content-Type": "application/json" },
    body: JSON.stringify({ amount: plan.amount_paise, currency: "INR", receipt, notes: { user_id: user.id, plan_code: plan.code } })
  });
  const order = await response.json();
  if (!response.ok) return reply({ error: "Payment order could not be created" }, 502);
  const { error: saveError } = await admin.from("payment_orders").insert({
    user_id: user.id, plan_code: plan.code, provider_order_id: order.id,
    amount_paise: plan.amount_paise, currency: "INR", status: "created"
  });
  if (saveError) return reply({ error: "Order record could not be saved" }, 500);
  return reply({ orderId: order.id, amount: order.amount, currency: order.currency, keyId, planName: plan.name });
});
