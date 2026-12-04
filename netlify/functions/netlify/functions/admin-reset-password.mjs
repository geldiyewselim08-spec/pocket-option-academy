admin-reset-password.mjs
import { createClient } from "@supabase/supabase-js";

export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const resetToken = process.env.ADMIN_RESET_TOKEN;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.SUPABASE_URL;

    if (!resetToken || !serviceKey || !supabaseUrl) {
      return new Response("Server configuration missing", {
        status: 500,
      });
    }

    const suppliedToken = req.headers.get("x-reset-token");

    if (!suppliedToken || suppliedToken !== resetToken) {
      return new Response("Unauthorized", { status: 401 });
    }

    const { password } = await req.json();

    if (typeof password !== "string" || password.length < 12) {
      return new Response("Password must be at least 12 characters", {
        status: 400,
      });
    }

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data, error } = await supabase.auth.admin.updateUserById(
      "86c6d855-1799-4f26-a176-7c8892a3523d",
      {
        email: "admin@academy.local",
        password,
        email_confirm: true,
      }
    );

    if (error) {
      return new Response(error.message, { status: 400 });
    }

    return new Response(
      JSON.stringify({ success: true, email: data.user.email }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch {
    return new Response("Invalid request", { status: 400 });
  }
};
