import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const USERNAME_RE = /^[A-Za-z0-9_-]{3,24}$/;
const RECOVERY_HEX_RE = /^[a-f0-9]{32}$/;
const EMAIL_PROVIDER_DISABLED_MSG =
  "Supabase Auth đang tắt Email Provider. Admin hãy vào Supabase Dashboard → Authentication → Providers → Email → BẬT 'Enable Email provider' (và TẮT 'Confirm email') rồi Lưu.";

function isEmailProviderDisabled(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code ?? "").toLowerCase();
  const msg = String(err.message ?? "").toLowerCase();
  return code === "email_provider_disabled" || msg.includes("email logins are disabled");
}

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function makeRecoveryCode(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  return hex.match(/.{4}/g)!.join("-");
}

function normalizeRecoveryHex(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\s-]/g, "").toLowerCase();
}

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function syntheticEmail(loginKey: string): string {
  return `${loginKey}@stickman.user`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return json(405, { error: "Phương thức không được hỗ trợ." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return json(500, { error: "Thiếu biến môi trường Supabase trên Edge Function." });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const supabaseAnon = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return json(400, { error: "Dữ liệu gửi lên không hợp lệ." });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return json(400, { error: "Dữ liệu JSON không hợp lệ." });
  }

  const action = String(body.action ?? "").trim();

  try {
    if (action === "register") {
      const username = typeof body.username === "string" ? body.username.trim() : "";
      const password = typeof body.password === "string" ? body.password : "";
      if (!USERNAME_RE.test(username)) {
        return json(400, { error: "Tên đăng nhập cần 3–24 ký tự gồm chữ không dấu, số, _ hoặc -." });
      }
      if (password.length < 8 || password.length > 128) {
        return json(400, { error: "Mật khẩu cần từ 8 đến 128 ký tự." });
      }

      const loginKey = username.toLowerCase();
      const { data: existingRows } = await supabaseAdmin.rpc("sr_lookup_cloud_login", { p_login: loginKey });
      if (Array.isArray(existingRows) && existingRows.length > 0) {
        return json(409, { error: "Tên đăng nhập đã có người sử dụng." });
      }

      const email = syntheticEmail(loginKey);
      const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { username },
      });

      if (createErr || !created?.user) {
        const msg = (createErr?.message ?? "").toLowerCase();
        if (msg.includes("already") || msg.includes("exists")) {
          return json(409, { error: "Tên đăng nhập đã có người sử dụng." });
        }
        return json(400, { error: "Không thể tạo tài khoản lúc này. Hãy thử tên khác." });
      }

      const recoveryCode = makeRecoveryCode();
      const recoveryHex = normalizeRecoveryHex(recoveryCode);
      const recoveryHash = await sha256Hex(recoveryHex);

      const { error: recErr } = await supabaseAdmin.rpc("sr_upsert_cloud_recovery", {
        p_user_id: created.user.id,
        p_login_key: loginKey,
        p_recovery_hash: recoveryHash,
      });
      if (recErr) {
        await supabaseAdmin.auth.admin.deleteUser(created.user.id);
        return json(500, { error: "Chưa thể lưu mã khôi phục cho tài khoản mới." });
      }

      const { data: signInData, error: signInErr } = await supabaseAnon.auth.signInWithPassword({
        email,
        password,
      });
      if (signInErr || !signInData.session) {
        await supabaseAdmin.auth.admin.deleteUser(created.user.id);
        if (isEmailProviderDisabled(signInErr)) {
          return json(503, { error: EMAIL_PROVIDER_DISABLED_MSG });
        }
        return json(500, { error: "Chưa mở được phiên đăng nhập cho tài khoản mới. Đã hoàn tác để bạn thử lại." });
      }

      return json(200, {
        ok: true,
        username,
        recoveryCode,
        session: {
          access_token: signInData.session.access_token,
          refresh_token: signInData.session.refresh_token,
        },
      });
    }

    if (action === "login") {
      const identifier = typeof body.identifier === "string" ? body.identifier.trim() : "";
      const password = typeof body.password === "string" ? body.password : "";
      if (!identifier || !password) {
        return json(400, { error: "Hãy nhập tên đăng nhập và mật khẩu." });
      }

      let email = "";
      if (identifier.includes("@")) {
        email = identifier.toLowerCase();
      } else {
        const loginKey = identifier.toLowerCase();
        const { data: matched } = await supabaseAdmin.rpc("sr_lookup_cloud_login", { p_login: loginKey });
        const row = Array.isArray(matched) ? matched[0] : null;
        if (row?.user_id) {
          const { data: userRes } = await supabaseAdmin.auth.admin.getUserById(row.user_id);
          email = userRes?.user?.email ?? syntheticEmail(loginKey);
        } else {
          email = syntheticEmail(loginKey);
        }
      }

      const { data: signInData, error: signInErr } = await supabaseAnon.auth.signInWithPassword({
        email,
        password,
      });
      if (signInErr || !signInData.session) {
        if (isEmailProviderDisabled(signInErr)) {
          return json(503, { error: EMAIL_PROVIDER_DISABLED_MSG });
        }
        return json(401, { error: "Tên đăng nhập hoặc mật khẩu không đúng." });
      }

      return json(200, {
        ok: true,
        session: {
          access_token: signInData.session.access_token,
          refresh_token: signInData.session.refresh_token,
        },
      });
    }

    if (action === "recover") {
      const username = typeof body.username === "string" ? body.username.trim() : "";
      const recoveryHex = normalizeRecoveryHex(body.recoveryCode);
      const password = typeof body.password === "string" ? body.password : "";
      if (!username || !RECOVERY_HEX_RE.test(recoveryHex)) {
        return json(400, { error: "Tên đăng nhập hoặc mã khôi phục không hợp lệ." });
      }
      if (password.length < 8 || password.length > 128) {
        return json(400, { error: "Mật khẩu mới cần từ 8 đến 128 ký tự." });
      }

      const loginKey = username.toLowerCase();
      const { data: matched } = await supabaseAdmin.rpc("sr_lookup_cloud_login", { p_login: loginKey });
      const row = Array.isArray(matched) ? matched[0] : null;
      if (!row?.user_id || !row?.recovery_hash) {
        return json(401, { error: "Tên đăng nhập hoặc mã khôi phục không đúng." });
      }

      const incomingHash = await sha256Hex(recoveryHex);
      if (!timingSafeEqualHex(String(row.recovery_hash), incomingHash)) {
        return json(401, { error: "Tên đăng nhập hoặc mã khôi phục không đúng." });
      }

      const { data: updatedUser, error: updErr } = await supabaseAdmin.auth.admin.updateUserById(row.user_id, {
        password,
      });
      if (updErr || !updatedUser?.user?.email) {
        return json(500, { error: "Chưa thể đặt lại mật khẩu lúc này." });
      }

      const nextRecoveryCode = makeRecoveryCode();
      const nextRecoveryHash = await sha256Hex(normalizeRecoveryHex(nextRecoveryCode));
      await supabaseAdmin.rpc("sr_upsert_cloud_recovery", {
        p_user_id: row.user_id,
        p_login_key: String(row.login_key || loginKey),
        p_recovery_hash: nextRecoveryHash,
      });

      const { data: signInData, error: signInErr } = await supabaseAnon.auth.signInWithPassword({
        email: updatedUser.user.email,
        password,
      });
      if (signInErr || !signInData.session) {
        if (isEmailProviderDisabled(signInErr)) {
          return json(503, { error: EMAIL_PROVIDER_DISABLED_MSG });
        }
        return json(500, { error: "Đã đặt lại mật khẩu nhưng chưa mở được phiên mới. Hãy đăng nhập lại." });
      }

      return json(200, {
        ok: true,
        recoveryCode: nextRecoveryCode,
        session: {
          access_token: signInData.session.access_token,
          refresh_token: signInData.session.refresh_token,
        },
      });
    }

    if (action === "rotate-recovery") {
      const authHeader = req.headers.get("authorization") ?? "";
      const token = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";
      if (!token) {
        return json(401, { error: "Bạn cần đăng nhập để tạo mã khôi phục mới." });
      }

      const { data: callerRes, error: callerErr } = await supabaseAdmin.auth.getUser(token);
      if (callerErr || !callerRes?.user?.email) {
        return json(401, { error: "Phiên đăng nhập không hợp lệ." });
      }

      const password = typeof body.password === "string" ? body.password : "";
      if (!password) {
        return json(400, { error: "Hãy nhập mật khẩu hiện tại." });
      }

      const { error: verifyErr } = await supabaseAnon.auth.signInWithPassword({
        email: callerRes.user.email,
        password,
      });
      if (verifyErr) {
        if (isEmailProviderDisabled(verifyErr)) {
          return json(503, { error: EMAIL_PROVIDER_DISABLED_MSG });
        }
        return json(401, { error: "Mật khẩu hiện tại không đúng." });
      }

      const { data: saveRow } = await supabaseAdmin
        .from("player_saves")
        .select("username")
        .eq("user_id", callerRes.user.id)
        .maybeSingle();

      const loginKey = String(
        saveRow?.username ||
          (typeof callerRes.user.user_metadata?.username === "string" ? callerRes.user.user_metadata.username : "") ||
          callerRes.user.email.split("@")[0]
      ).toLowerCase();

      const nextRecoveryCode = makeRecoveryCode();
      const nextRecoveryHash = await sha256Hex(normalizeRecoveryHex(nextRecoveryCode));
      const { error: saveErr } = await supabaseAdmin.rpc("sr_upsert_cloud_recovery", {
        p_user_id: callerRes.user.id,
        p_login_key: loginKey,
        p_recovery_hash: nextRecoveryHash,
      });
      if (saveErr) {
        return json(500, { error: "Chưa thể lưu mã khôi phục mới." });
      }

      return json(200, { ok: true, recoveryCode: nextRecoveryCode });
    }

    return json(404, { error: "Hành động xác thực không tồn tại." });
  } catch (err) {
    console.error("username-auth error:", err);
    return json(500, { error: "Lỗi máy chủ xác thực. Hãy thử lại." });
  }
});
