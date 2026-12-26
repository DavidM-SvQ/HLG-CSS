import crypto from "crypto";
import dns from "dns/promises";
import net from "net";

interface UrlAllowlistPolicy {
  allowedHosts: Array<string | RegExp>;
  validatePath?: (url: URL) => boolean;
}

const GOOGLE_SHEETS_INITIAL_POLICY: UrlAllowlistPolicy = {
  allowedHosts: ["docs.google.com", "sheets.googleapis.com"],
  validatePath: (url: URL) => {
    if (url.hostname.toLowerCase() === "docs.google.com") {
      return url.pathname.startsWith("/spreadsheets/");
    }
    return true;
  },
};

const GOOGLE_SHEETS_REDIRECT_POLICY: UrlAllowlistPolicy = {
  allowedHosts: [
    "docs.google.com",
    "sheets.googleapis.com",
    /^[a-z0-9-]+(\.[a-z0-9-]+)*\.googleusercontent\.com$/i,
    /^[a-z0-9-]+(\.[a-z0-9-]+)*\.usercontent\.google\.com$/i,
  ],
};

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  return false;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  const ipVersion = net.isIP(normalized);
  if (ipVersion === 4) return isPrivateIpv4(normalized);
  if (ipVersion === 6) {
    if (normalized === "::" || normalized === "::1") return true;
    if (normalized.startsWith("::ffff:")) {
      const mapped = normalized.slice(7);
      if (net.isIP(mapped) === 4) return isPrivateIpv4(mapped);
    }
    const firstHextet = normalized.split(":")[0] || "";
    if (firstHextet.startsWith("fc") || firstHextet.startsWith("fd")) return true;
    if (/^fe[89ab]/.test(firstHextet)) return true;
    if (firstHextet.startsWith("ff")) return true;
    return false;
  }
  return true;
}

function matchesHostPolicy(hostname: string, policy: UrlAllowlistPolicy): boolean {
  return policy.allowedHosts.some((entry) =>
    typeof entry === "string" ? hostname === entry.toLowerCase() : entry.test(hostname)
  );
}

async function validateExternalUrl(rawUrl: string, policy: UrlAllowlistPolicy): Promise<URL> {
  if (typeof rawUrl !== "string" || rawUrl.trim().length === 0 || rawUrl.length > 2048) {
    throw new Error("URL inválida o demasiado larga.");
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Formato de URL inválido.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Solo se permiten URLs con protocolo HTTPS.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("La URL no puede contener credenciales.");
  }
  if (parsed.port !== "" && parsed.port !== "443") {
    throw new Error("Puerto no permitido en la URL.");
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!hostname || net.isIP(hostname) !== 0) {
    throw new Error("No se permiten direcciones IP directas.");
  }
  if (hostname === "accounts.google.com") {
    throw new Error(
      "El documento pide iniciar sesión en Google. Configúralo como 'Cualquier usuario con el enlace puede leer'."
    );
  }
  if (!matchesHostPolicy(hostname, policy)) {
    throw new Error(`Dominio no permitido: ${hostname}`);
  }
  if (policy.validatePath && !policy.validatePath(parsed)) {
    throw new Error("Ruta no permitida para este dominio.");
  }

  let records: Array<{ address: string }>;
  try {
    records = await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error("No se pudo resolver el dominio solicitado.");
  }

  if (!records.length || records.some((rec) => isPrivateOrReservedIp(rec.address))) {
    throw new Error("El dominio resuelve a una dirección de red no permitida.");
  }

  return parsed;
}

async function readResponseWithSizeLimit(response: Response, maxBytes: number): Promise<string> {
  const contentLengthHeader = response.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number.parseInt(contentLengthHeader, 10);
    if (!Number.isNaN(declaredLength) && declaredLength > maxBytes) {
      throw new Error("La respuesta supera el tamaño máximo permitido.");
    }
  }

  if (!response.body) return "";

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel();
          throw new Error("La respuesta supera el tamaño máximo permitido.");
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder("utf-8").decode(combined);
}

async function safeFetchGoogleSheet(rawUrl: string): Promise<string> {
  const maxRedirects = 5;
  const maxBytes = 25 * 1024 * 1024;
  let currentUrl = await validateExternalUrl(rawUrl, GOOGLE_SHEETS_INITIAL_POLICY);

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20_000);

    try {
      const response = await fetch(currentUrl.toString(), {
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; FantasyHLG/1.0)",
          Accept: "text/csv,text/plain;q=0.9,*/*;q=0.8",
        },
        redirect: "manual",
        signal: controller.signal,
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) throw new Error("Redirección sin destino válido.");
        if (hop === maxRedirects) throw new Error("Demasiadas redirecciones al consultar el recurso.");
        const resolvedNext = new URL(location, currentUrl).toString();
        currentUrl = await validateExternalUrl(resolvedNext, GOOGLE_SHEETS_REDIRECT_POLICY);
        continue;
      }

      if (!response.ok) {
        throw new Error(
          `Google Sheets devolvió HTTP ${response.status}. Verifica que el enlace sea correcto y público.`
        );
      }

      return await readResponseWithSizeLimit(response, maxBytes);
    } catch (error: any) {
      if (error?.name === "AbortError") {
        throw new Error("Tiempo de espera agotado al consultar Google Sheets.");
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw new Error("No se pudo completar la descarga desde Google Sheets.");
}

const verifiedAdminTokenCache = new Map<string, { email: string; expiresAt: number }>();

async function verifySupabaseAdminToken(
  token: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
  const supabaseAnonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    return { ok: false, status: 503, error: "Autenticación de Supabase no configurada en el servidor." };
  }

  const envAdmins = process.env.ADMIN_EMAIL || "davidmv1985@gmail.com";
  const allowedAdmins = envAdmins
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const cached = verifiedAdminTokenCache.get(tokenHash);
  if (cached && cached.expiresAt > Date.now()) {
    if (allowedAdmins.includes(cached.email)) return { ok: true, status: 200 };
    return { ok: false, status: 403, error: "Acceso restringido a administradores." };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const authResponse = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: supabaseAnonKey,
      },
      signal: controller.signal,
    });

    if (!authResponse.ok) {
      return { ok: false, status: 401, error: "Sesión no válida o expirada." };
    }

    const user = (await authResponse.json()) as { email?: string };
    const email = (user?.email || "").trim().toLowerCase();
    if (!email) {
      return { ok: false, status: 401, error: "No se pudo verificar el usuario." };
    }

    verifiedAdminTokenCache.set(tokenHash, { email, expiresAt: Date.now() + 30_000 });
    if (!allowedAdmins.includes(email)) {
      return { ok: false, status: 403, error: "Acceso restringido a administradores." };
    }
    return { ok: true, status: 200 };
  } catch {
    return { ok: false, status: 502, error: "No se pudo verificar la sesión con Supabase." };
  } finally {
    clearTimeout(timeoutId);
  }
}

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
      sameOrigin = Boolean(
        expectedHost && originOrReferer && new URL(originOrReferer).host.toLowerCase() === expectedHost
      );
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
    const text = await safeFetchGoogleSheet(sheetUrl);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(text);
  } catch (error: any) {
    const message = error?.message || "No se pudo descargar la hoja de cálculo.";
    const status =
      message.includes("no permitido") || message.includes("inválid")
        ? 400
        : 502;
    res.setHeader("Content-Type", "application/json");
    return res.status(status).json({ error: message });
  }
}
