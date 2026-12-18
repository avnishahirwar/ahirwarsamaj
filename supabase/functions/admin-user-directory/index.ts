import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return reply({ error: "Sign in required" }, 401);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) {
    return reply({ error: "Admin directory is not configured" }, 503);
  }

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: { user }, error: authError } = await caller.auth.getUser();
  if (authError || !user) return reply({ error: "Invalid session" }, 401);

  const service = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: role, error: roleError } = await service
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError) return reply({ error: "Could not verify administrator access" }, 403);
  if (role?.role !== "admin") return reply({ error: "Administrator permission required" }, 403);

  let body: { page?: number; perPage?: number } = {};
  try {
    body = await req.json();
  } catch {
    return reply({ error: "Invalid request body" }, 400);
  }

  const page = Number.isInteger(body.page) && (body.page ?? 0) > 0 ? body.page! : 1;
  const requestedSize = Number.isInteger(body.perPage) ? body.perPage! : 50;
  const perPage = Math.min(100, Math.max(1, requestedSize));

  const { data, error } = await service.auth.admin.listUsers({ page, perPage });
  if (error) return reply({ error: "Could not load accounts" }, 502);

  const users = (data.users || []).map((item) => ({
    id: item.id,
    email: item.email ?? null,
    email_confirmed_at: item.email_confirmed_at ?? null,
    created_at: item.created_at,
    last_sign_in_at: item.last_sign_in_at ?? null,
    banned_until: item.banned_until ?? null
  }));

  return reply({ users, page, perPage, hasMore: users.length === perPage });
});
