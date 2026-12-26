import crypto from "crypto";
import dns from "dns/promises";
import net from "net";
import type { NextFunction, Request, Response } from "express";

export interface UrlAllowlistPolicy {
  allowedHosts: Array<string | RegExp>;
  validatePath?: (url: URL) => boolean;
}

export interface SafeFetchOptions {
  initialPolicy: UrlAllowlistPolicy;
  redirectPolicy?: UrlAllowlistPolicy;
  timeoutMs: number;
  maxBytes: number;
  maxRedirects?: number;
  headers?: Record<string, string>;
}

export const GOOGLE_SHEETS_INITIAL_POLICY: UrlAllowlistPolicy = {
  allowedHosts: ["docs.google.com", "sheets.googleapis.com"],
  validatePath: (url: URL) => {
    if (url.hostname.toLowerCase() === "docs.google.com") {
      return url.pathname.startsWith("/spreadsheets/");
    }
    return true;
  },
};

export const GOOGLE_SHEETS_REDIRECT_POLICY: UrlAllowlistPolicy = {
  allowedHosts: [
    "docs.google.com",
    "sheets.googleapis.com",
    /^[a-z0-9-]+(\.[a-z0-9-]+)*\.googleusercontent\.com$/i,
    /^[a-z0-9-]+(\.[a-z0-9-]+)*\.usercontent\.google\.com$/i,
  ],
};

export const FIRST_CYCLING_POLICY: UrlAllowlistPolicy = {
  allowedHosts: ["firstcycling.com", "www.firstcycling.com"],
};

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a >= 224) return true; // multicast & reserved
  return false;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  const ipVersion = net.isIP(normalized);
  if (ipVersion === 4) {
    return isPrivateIpv4(normalized);
  }
  if (ipVersion === 6) {
    if (normalized === "::" || normalized === "::1") return true;
    if (normalized.startsWith("::ffff:")) {
      const mapped = normalized.slice(7);
      if (net.isIP(mapped) === 4) return isPrivateIpv4(mapped);
    }
    const firstHextet = normalized.split(":")[0] || "";
    if (firstHextet.startsWith("fc") || firstHextet.startsWith("fd")) return true; // fc00::/7
    if (/^fe[89ab]/.test(firstHextet)) return true; // fe80::/10
    if (firstHextet.startsWith("ff")) return true; // multicast
    return false;
  }
  return true;
}

function matchesHostPolicy(hostname: string, policy: UrlAllowlistPolicy): boolean {
  return policy.allowedHosts.some((entry) =>
    typeof entry === "string" ? hostname === entry.toLowerCase() : entry.test(hostname)
  );
}

export async function validateExternalUrl(
  rawUrl: string,
  policy: UrlAllowlistPolicy
): Promise<URL> {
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

async function readResponseWithSizeLimit(
  response: globalThis.Response,
  maxBytes: number
): Promise<string> {
  const contentLengthHeader = response.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number.parseInt(contentLengthHeader, 10);
    if (!Number.isNaN(declaredLength) && declaredLength > maxBytes) {
      throw new Error("La respuesta supera el tamaño máximo permitido.");
    }
  }

  if (!response.body) {
    return "";
  }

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

export async function safeFetchText(
  rawUrl: string,
  options: SafeFetchOptions
): Promise<{ text: string; contentType: string; status: number }> {
  const maxRedirects = options.maxRedirects ?? 5;
  let currentUrl = await validateExternalUrl(rawUrl, options.initialPolicy);

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs);

    try {
      const response = await fetch(currentUrl.toString(), {
        method: "GET",
        headers: options.headers,
        redirect: "manual",
        signal: controller.signal,
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) {
          throw new Error("Redirección sin destino válido.");
        }
        if (hop === maxRedirects) {
          throw new Error("Demasiadas redirecciones al consultar el recurso.");
        }
        const resolvedNext = new URL(location, currentUrl).toString();
        currentUrl = await validateExternalUrl(
          resolvedNext,
          options.redirectPolicy ?? options.initialPolicy
        );
        continue;
      }

      if (!response.ok) {
        throw new Error(`El servidor externo respondió con estado ${response.status}`);
      }

      const text = await readResponseWithSizeLimit(response, options.maxBytes);
      return {
        text,
        contentType: response.headers.get("content-type") || "text/plain; charset=utf-8",
        status: response.status,
      };
    } catch (error: any) {
      if (error?.name === "AbortError") {
        throw new Error("Tiempo de espera agotado al consultar el servidor externo.");
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw new Error("No se pudo completar la solicitud externa.");
}

// Per-IP sliding-window rate limiter
export function createRateLimiter({
  windowMs,
  maxRequests,
}: {
  windowMs: number;
  maxRequests: number;
}) {
  const buckets = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const timestamps = (buckets.get(ip) || []).filter((ts) => now - ts < windowMs);

    if (timestamps.length >= maxRequests) {
      res.status(429).json({
        error: "Demasiadas solicitudes en poco tiempo. Espera unos segundos e inténtalo de nuevo.",
      });
      return;
    }

    timestamps.push(now);
    buckets.set(ip, timestamps);

    // Occasional cleanup to prevent unbounded growth
    if (buckets.size > 500) {
      for (const [key, list] of buckets.entries()) {
        const active = list.filter((ts) => now - ts < windowMs);
        if (active.length === 0) buckets.delete(key);
        else buckets.set(key, active);
      }
    }

    next();
  };
}

// Short-lived cache for verified Supabase admin tokens (keyed by SHA-256 hash)
const verifiedAdminTokenCache = new Map<string, { email: string; expiresAt: number }>();

function getAllowedAdminEmails(): string[] {
  const envAdmins = process.env.ADMIN_EMAIL || "davidmv1985@gmail.com";
  return envAdmins
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function isSameOriginRequest(req: Request): boolean {
  const expectedHost = (req.headers["x-forwarded-host"] || req.headers.host || "")
    .toString()
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (!expectedHost) return false;

  const originOrReferer = (req.headers.origin || req.headers.referer || "").toString();
  if (!originOrReferer) return false;

  try {
    const parsed = new URL(originOrReferer);
    return parsed.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

export async function verifySupabaseAdminToken(
  token: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
  const supabaseAnonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      ok: false,
      status: 503,
      error: "Autenticación de Supabase no configurada en el servidor.",
    };
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const cached = verifiedAdminTokenCache.get(tokenHash);
  const allowedAdmins = getAllowedAdminEmails();

  if (cached && cached.expiresAt > Date.now()) {
    if (allowedAdmins.includes(cached.email)) {
      return { ok: true, status: 200 };
    }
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

    verifiedAdminTokenCache.set(tokenHash, {
      email,
      expiresAt: Date.now() + 30_000,
    });

    if (verifiedAdminTokenCache.size > 200) {
      const now = Date.now();
      for (const [k, v] of verifiedAdminTokenCache.entries()) {
        if (v.expiresAt <= now) verifiedAdminTokenCache.delete(k);
      }
    }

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

export async function requireAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const supabaseConfigured = Boolean(
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
      (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)
  );

  if (!supabaseConfigured) {
    // Allow strictly same-origin requests only when Supabase auth isn't configured in local dev
    if (isSameOriginRequest(req)) {
      next();
      return;
    }
    res.status(401).json({ error: "Autenticación requerida." });
    return;
  }

  const authHeader = req.headers.authorization || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();

  if (!token) {
    res.status(401).json({ error: "Debes iniciar sesión como administrador para usar esta función." });
    return;
  }

  const verification = await verifySupabaseAdminToken(token);
  if (!verification.ok) {
    res.status(verification.status).json({ error: verification.error });
    return;
  }

  next();
}
