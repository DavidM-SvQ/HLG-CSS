import {
  GOOGLE_SHEETS_INITIAL_POLICY,
  GOOGLE_SHEETS_REDIRECT_POLICY,
  safeFetchText,
  verifySupabaseAdminToken,
} from "../server/security";

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const supabaseConfigured = Boolean(
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
      (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)
  );

  if (supabaseConfigured) {
    const authHeader = String(req.headers?.authorization || "");
    const token = authHeader.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
    if (!token) {
      return res.status(401).json({ error: "Debes iniciar sesión como administrador." });
    }
    const check = await verifySupabaseAdminToken(token);
    if (!check.ok) {
      return res.status(check.status).json({ error: check.error });
    }
  } else {
    const expectedHost = String(req.headers?.["x-forwarded-host"] || req.headers?.host || "")
      .split(",")[0]
      .trim()
      .toLowerCase();
    const originOrReferer = String(req.headers?.origin || req.headers?.referer || "");
    let sameOrigin = false;
    try {
      sameOrigin = Boolean(expectedHost && originOrReferer && new URL(originOrReferer).host.toLowerCase() === expectedHost);
    } catch {
      sameOrigin = false;
    }
    if (!sameOrigin) {
      return res.status(401).json({ error: "Autenticación requerida." });
    }
  }

  const sheetUrl = typeof req.query?.url === "string" ? req.query.url : "";
  if (!sheetUrl) {
    return res.status(400).json({ error: "Falta el parámetro 'url'." });
  }

  try {
    const { text } = await safeFetchText(sheetUrl, {
      initialPolicy: GOOGLE_SHEETS_INITIAL_POLICY,
      redirectPolicy: GOOGLE_SHEETS_REDIRECT_POLICY,
      timeoutMs: 20_000,
      maxBytes: 25 * 1024 * 1024,
      maxRedirects: 5,
    });

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(text);
  } catch (error: any) {
    const status =
      error?.message?.includes("no permitido") || error?.message?.includes("inválid")
        ? 400
        : 502;
    res.setHeader("Content-Type", "application/json");
    return res.status(status).json({
      error: error?.message || "No se pudo descargar la hoja de cálculo.",
    });
  }
}
