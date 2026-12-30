// Supabase Edge Function: never expose SUPABASE_SERVICE_ROLE_KEY to the frontend.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const caller = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: request.headers.get("Authorization") ?? "" } },
    });
    const { data: { user } } = await caller.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: cors });

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: callerProfile } = await admin.from("profiles").select("role,is_active").eq("id", user.id).maybeSingle();
    if (callerProfile?.role !== "super_admin" || !callerProfile.is_active) {
      return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: cors });
    }

    const body = await request.json();
    const { full_name, email, mobile, mess_id } = body;
    if (!full_name || !email || !mobile || !mess_id) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400, headers: cors });
    }
    const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).ilike("user_id", "MESS-OWNER-%");
    const user_id = `MESS-OWNER-${String((count ?? 0) + 1).padStart(3, "0")}`;
    const tempPassword = crypto.randomUUID().replaceAll("-", "").slice(0, 16) + "A1!";
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email, phone: mobile, password: tempPassword, email_confirm: false, phone_confirm: false,
      user_metadata: { full_name, user_id, mess_id },
    });
    if (createError) throw createError;
    const { error: profileError } = await admin.from("profiles").insert({
      id: created.user.id, user_id, full_name, role: "owner", mess_id,
      email, mobile, must_change_password: true, is_active: true,
    });
    if (profileError) throw profileError;
    return new Response(JSON.stringify({ user_id, temporary_password: tempPassword }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), { status: 400, headers: cors });
  }
});
