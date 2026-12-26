import "dotenv/config";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import * as cheerio from "cheerio";
import {
  FIRST_CYCLING_POLICY,
  GOOGLE_SHEETS_INITIAL_POLICY,
  GOOGLE_SHEETS_REDIRECT_POLICY,
  createRateLimiter,
  requireAdminAuth,
  safeFetchText,
} from "./server/security";

let sharedGeminiClient: GoogleGenAI | null = null;
let cachedGeminiApiKey: string | undefined;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  if (!sharedGeminiClient || cachedGeminiApiKey !== apiKey) {
    sharedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    cachedGeminiApiKey = apiKey;
  }

  return sharedGeminiClient;
}

function safeJsonSection(value: unknown, maxChars: number): string {
  try {
    const serialized = JSON.stringify(value ?? [], null, 2);
    if (serialized.length <= maxChars) return serialized;
    return `${serialized.slice(0, maxChars)}\n... [truncado por límite de tamaño]`;
  } catch {
    return "[]";
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set("trust proxy", 1);

  // Enable JSON request body parsing with reasonable size limit
  app.use(express.json({ limit: "2mb" }));

  const narrativeRateLimit = createRateLimiter({ windowMs: 60_000, maxRequests: 5 });
  const proxySheetRateLimit = createRateLimiter({ windowMs: 60_000, maxRequests: 40 });
  const scraperRateLimit = createRateLimiter({ windowMs: 60_000, maxRequests: 20 });

const ALLOWED_NARRATIVE_TONES = new Set(["periodistica", "epica", "analitica"]);

function normalizeTone(raw: unknown): "periodistica" | "epica" | "analitica" {
  if (typeof raw === "string" && ALLOWED_NARRATIVE_TONES.has(raw.trim().toLowerCase())) {
    return raw.trim().toLowerCase() as "periodistica" | "epica" | "analitica";
  }
  return "periodistica";
}

function getToneDirective(tone: "periodistica" | "epica" | "analitica"): string {
  switch (tone) {
    case "epica":
      return "Estilo épico y literario de gran clásica ciclista, vibrante, con metáforas del pelotón, tensión dramática y ritmo narrativo apasionante.";
    case "analitica":
      return "Estilo analítico y técnico de director deportivo: preciso con cifras, porcentajes, márgenes, tendencias del draft y decisiones tácticas clave.";
    default:
      return "Estilo crónica periodística deportiva profesional (estilo Marca o El País): ágil, ameno, riguroso con los datos e ingenioso.";
  }
}

  // AI narrative generation endpoint (admin-only, rate-limited)
  app.post(
    "/api/generate-narrative",
    narrativeRateLimit,
    requireAdminAuth,
    async (req, res) => {
      const {
        raceName,
        season,
        tone: rawTone,
        teamsData,
        stagesData,
        retiredData,
        streaksAndStatsData,
        draftPicksData,
      } = req.body ?? {};

      if (typeof raceName !== "string" || raceName.trim().length === 0 || raceName.length > 200) {
        return res.status(400).json({ error: "El parámetro 'raceName' es obligatorio y debe ser un texto válido." });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            "GEMINI_API_KEY no está configurado en las variables de entorno del servidor. Añádelo en Settings > Secrets para generar crónicas con IA.",
        });
      }

      const cleanRaceName = raceName.trim();
      const cleanSeason =
        typeof season === "string" && season.trim().length > 0 && season.trim().length <= 20
          ? season.trim()
          : "";
      const tone = normalizeTone(rawTone);
      const modelId = "gemini-helium";

      try {
        console.log(`[AI Narrative] Generating chronicle for race: ${cleanRaceName} (${tone})`);

        const promptString = `Redacta una crónica periodística deportiva de ciclismo completa, emocionante y rigurosa en español para la carrera "${cleanRaceName}"${cleanSeason ? ` (Temporada ${cleanSeason})` : ""}.

Aquí tienes los datos reales de la carrera en el juego Fantasy Ciclismo HLG para analizarlos con precisión:

1. CLASIFICACIÓN DE EQUIPOS (Márgenes de puntos y posiciones):
${safeJsonSection(teamsData, 25_000)}

2. DESGLOSE DE ETAPAS / CLASIFICACIONES CLAVE (Rendimiento destacado):
${safeJsonSection(stagesData, 25_000)}

3. ESTADÍSTICAS AVANZADAS Y RACHAS DE MÁNAGERS:
${safeJsonSection(streaksAndStatsData, 20_000)}

4. RENDIMIENTO DEL DRAFT (Chollos de rondas bajas vs. Decepciones de rondas altas):
${safeJsonSection(draftPicksData, 20_000)}

5. CICLISTAS RETIRADOS (Abandonos dolorosos que perjudicaron a los mánagers):
${safeJsonSection(retiredData, 15_000)}

Instrucciones obligatorias de formato e identidad:
- Mantén siempre los nombres de equipos y ciclistas exactamente tal como aparecen en los datos facilitados (sin inventar nombres ni alterar cifras).
- ${getToneDirective(tone)}
- Extensión recomendada: entre 450 y 750 palabras, bien estructurado y fácil de leer.
- Comienza con un TÍTULO llamativo en Markdown: "# ..."
- Organiza el artículo exactamente en estas secciones usando "##":
  - "## Batalla de Mánagers en el Fantasy" (podio, diferencias y lucha por el triunfo)
  - "## Consistencia, Rachas y Sequías" (quién puntuó en todas las jornadas, rachas destacadas y sequías según los datos)
  - "## El Mercado del Draft: Chollos y Decepciones" (corredores destacados de rondas tardías y decepciones de rondas altas)
  - "## El Drama de los Abandonos y Claves Finales" (cómo afectaron las retiradas y balance final)
- Si algún bloque no tiene datos (por ejemplo, una carrera sin retirados o de un solo día sin etapas), indícalo brevemente de forma natural sin inventar hechos.
- Devuelve únicamente Markdown limpio (sin bloques \`\`\`markdown).`;

        const interaction = await ai.interactions.create({
          model: modelId,
          input: promptString,
          system_instruction:
            "Eres el cronista oficial del Fantasy Ciclismo HLG, redactor deportivo experto en ciclismo profesional y analista estadístico. Escribes crónicas apasionantes en español, 100% fieles a los datos proporcionados, usando exclusivamente Markdown limpio.",
          generation_config: {
            thinking_level: "low",
          },
          store: false,
        });

        const text = interaction.output_text?.trim();
        if (!text) {
          throw new Error("El modelo no devolvió contenido.");
        }

        return res.json({
          narrative: text,
          model: modelId,
          tone,
          generatedAt: new Date().toISOString(),
        });
      } catch (error: any) {
        console.error("[AI Narrative] Error generating narrative:", error);
        const statusCode = Number(error?.status || error?.code);
        if (statusCode === 429) {
          return res.status(429).json({
            error: "Cuota de Gemini alcanzada temporalmente. Espera unos instantes o revisa tu plan en Settings > Secrets.",
          });
        }
        if (statusCode === 401 || statusCode === 403) {
          return res.status(502).json({
            error: "La clave GEMINI_API_KEY fue rechazada por la API. Revisa tu configuración en Settings > Secrets.",
          });
        }
        return res.status(500).json({
          error: "Hubo un error al generar la crónica con IA. Inténtalo de nuevo en unos segundos.",
        });
      }
    }
  );

  // AI race preview generation endpoint based on startlist + xPts predictor (admin-only, rate-limited)
  app.post(
    "/api/generate-preview",
    narrativeRateLimit,
    requireAdminAuth,
    async (req, res) => {
      const {
        raceName,
        season,
        raceCategory,
        isStageRace,
        tone: rawTone,
        baremoPool,
        totalStarters,
        historicalCoveragePct,
        teamsData,
        topCyclistsData,
        debutantesData,
      } = req.body ?? {};

      if (typeof raceName !== "string" || raceName.trim().length === 0 || raceName.length > 200) {
        return res.status(400).json({ error: "El parámetro 'raceName' es obligatorio y debe ser un texto válido." });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            "GEMINI_API_KEY no está configurado en las variables de entorno del servidor. Añádelo en Settings > Secrets para generar previas con IA.",
        });
      }

      const cleanRaceName = raceName.trim();
      const cleanSeason =
        typeof season === "string" && season.trim().length > 0 && season.trim().length <= 20
          ? season.trim()
          : "";
      const cleanCategory =
        typeof raceCategory === "string" && raceCategory.trim().length <= 80
          ? raceCategory.trim()
          : "Sin categoría";
      const tone = normalizeTone(rawTone);
      const modelId = "gemini-helium";

      try {
        console.log(`[AI Preview] Generating race preview for: ${cleanRaceName} (${tone})`);

        const promptString = `Redacta una PREVIA PERIODÍSTICA pre-carrera de ciclismo en español para "${cleanRaceName}"${cleanSeason ? ` (Temporada ${cleanSeason})` : ""}, combinando la lista de salida (startlist), el modelo estadístico Predictor xPts y el historial reciente de los corredores convocados en Fantasy Ciclismo HLG.

CONTEXTO DE LA PRUEBA:
- Categoría: ${cleanCategory}
- Formato: ${isStageRace ? "Vuelta por etapas" : "Clásica / Prueba de un día"}
- Corredores en lista de salida (drafteados): ${Number(totalStarters) || 0}
- Bolsa estimada del baremo: ${Number(baremoPool) || 0} pts
- Cobertura histórica del modelo: ${Number(historicalCoveragePct) || 0}%

1. RANKING DE EQUIPOS FAVORITOS (xPts proyectados, horquilla P25-P75, % probabilidad de victoria, corredores convocados y líder):
${safeJsonSection(teamsData, 22_000)}

2. TOP CICLISTAS PROYECTADOS (xPts, equipo fantasy, ronda del draft, media histórica, forma reciente y puntos acumulados):
${safeJsonSection(topCyclistsData, 22_000)}

3. DEBUTANTES / TAPADOS CON POTENCIAL O INCERTIDUMBRE:
${safeJsonSection(debutantesData, 12_000)}

Instrucciones obligatorias:
- Mantén fielmente los nombres de equipos, ciclistas, xPts y probabilidades proporcionados. Nunca inventes resultados que aún no se hayan corrido.
- ${getToneDirective(tone)}
- Extensión recomendada: entre 400 y 650 palabras, ágil y listo para compartir con la liga antes de la salida.
- Comienza con un TÍTULO llamativo en Markdown: "# Previa: ..."
- Organiza la previa exactamente en estas secciones usando "##":
  - "## Favoritos de la Liga y Batalla por el Triunfo" (analiza el Top-3 de equipos en xPts, probabilidades de victoria y duelos cerrados)
  - "## Estrellas y Hombres en Forma a Seguir" (destaca a los corredores con mayor xPts y mejor estado de forma reciente)
  - "## Tapados, Debutantes y Factores X" (menciona rondas tardías, debutantes o corredores capaces de romper los pronósticos)
  - "## Claves Tácticas y Veredicto Antes de la Salida" (resumen del baremo, riesgo/varianza y pronóstico final)
- Devuelve únicamente Markdown limpio (sin bloques \`\`\`markdown).`;

        const interaction = await ai.interactions.create({
          model: modelId,
          input: promptString,
          system_instruction:
            "Eres el analista y cronista previo oficial del Fantasy Ciclismo HLG. Redactas previas apasionantes antes de la salida basadas exclusivamente en los datos reales de startlist y proyecciones xPts facilitados, en español y en Markdown limpio.",
          generation_config: {
            thinking_level: "low",
          },
          store: false,
        });

        const text = interaction.output_text?.trim();
        if (!text) {
          throw new Error("El modelo no devolvió contenido.");
        }

        return res.json({
          preview: text,
          model: modelId,
          tone,
          generatedAt: new Date().toISOString(),
        });
      } catch (error: any) {
        console.error("[AI Preview] Error generating preview:", error);
        const statusCode = Number(error?.status || error?.code);
        if (statusCode === 429) {
          return res.status(429).json({
            error: "Cuota de Gemini alcanzada temporalmente. Espera unos instantes o revisa tu plan en Settings > Secrets.",
          });
        }
        if (statusCode === 401 || statusCode === 403) {
          return res.status(502).json({
            error: "La clave GEMINI_API_KEY fue rechazada por la API. Revisa tu configuración en Settings > Secrets.",
          });
        }
        return res.status(500).json({
          error: "Hubo un error al generar la previa con IA. Inténtalo de nuevo en unos segundos.",
        });
      }
    }
  );

  // Proxy endpoint for Google Sheets (allowlisted domains, size-capped, timeout, admin-only)
  app.get(
    "/api/proxy-sheet",
    proxySheetRateLimit,
    requireAdminAuth,
    async (req, res) => {
      const sheetUrl = typeof req.query.url === "string" ? req.query.url : "";
      if (!sheetUrl) {
        return res.status(400).json({ error: "Falta el parámetro 'url'." });
      }

      try {
        console.log(`[Proxy] Fetching Google Sheet CSV`);
        const { text } = await safeFetchText(sheetUrl, {
          initialPolicy: GOOGLE_SHEETS_INITIAL_POLICY,
          redirectPolicy: GOOGLE_SHEETS_REDIRECT_POLICY,
          timeoutMs: 20_000,
          maxBytes: 25 * 1024 * 1024, // 25 MB max for large multi-stage CSVs
          maxRedirects: 5,
        });

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        return res.send(text);
      } catch (error: any) {
        console.error("[Proxy] Error fetching sheet:", error?.message || error);
        const status = error?.message?.includes("no permitido") || error?.message?.includes("inválid")
          ? 400
          : 502;
        return res.status(status).json({
          error: error?.message || "No se pudo descargar la hoja de cálculo.",
        });
      }
    }
  );

  // FirstCycling scraping endpoint (strictly allowlisted to firstcycling.com, admin-only)
  app.post(
    "/api/fetch-first-cycling",
    scraperRateLimit,
    requireAdminAuth,
    async (req, res) => {
      const url = typeof req.body?.url === "string" ? req.body.url : "";
      if (!url) {
        return res.status(400).json({ error: "Falta el parámetro 'url'" });
      }

      try {
        console.log(`[FirstCycling Scraper] Fetching results page`);
        const { text: html } = await safeFetchText(url, {
          initialPolicy: FIRST_CYCLING_POLICY,
          redirectPolicy: FIRST_CYCLING_POLICY,
          timeoutMs: 15_000,
          maxBytes: 5 * 1024 * 1024, // 5 MB max HTML page
          maxRedirects: 3,
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          },
        });

        const $ = cheerio.load(html);

        // Parse Carrera, Etapa, Tipo, Year
        let carrera = "";
        let etapa = "";
        let tipo = "Etapa";
        let year = new Date().getFullYear().toString();

        const headerTitleText = $("div.col-md-12 h1, div.col-md-12 h2, h1, h2").first().text().trim();
        const titleText = $("title").text().trim();
        const workingTitle = headerTitleText || titleText;

        if (workingTitle) {
          const yearMatch = workingTitle.match(/\b(202\d)\b/);
          if (yearMatch) {
            year = yearMatch[1];
          }

          const stageMatch = workingTitle.match(/(?:Stage|Etapa)\s+(\d+)/i);
          if (stageMatch) {
            etapa = stageMatch[1];
            tipo = "Etapa";
          } else if (
            workingTitle.toLowerCase().includes("general classification") ||
            workingTitle.toLowerCase().includes("final")
          ) {
            tipo = "Clasificación final";
            etapa = "CG";
          }

          carrera = workingTitle
            .replace(/\b(202\d)\b/g, "")
            .replace(/(?:Stage|Etapa|Etappe)\s+\d+/gi, "")
            .replace(/results/gi, "")
            .replace(/resultados/gi, "")
            .replace(/classification/gi, "")
            .replace(/clasificación/gi, "")
            .replace(/general/gi, "")
            .replace(/final/gi, "")
            .replace(/firstcycling(?:\.com)?/gi, "")
            .replace(/first cycling/gi, "")
            .replace(/-\s*-\s*/g, "")
            .replace(/[||\-]/g, "")
            .trim()
            .replace(/\s+/g, " ");
        }

        // Try parsing from URL parameters as override
        try {
          const urlObj = new URL(url);
          const eParam = urlObj.searchParams.get("e");
          if (eParam) {
            const numEtapa = parseInt(eParam, 10);
            if (!isNaN(numEtapa)) {
              etapa = String(numEtapa);
              tipo = "Etapa";
            } else {
              etapa = eParam.toUpperCase();
              if (etapa === "CG" || etapa === "GENERAL") {
                tipo = "Clasificación final";
              }
            }
          }
          const yParam = urlObj.searchParams.get("y");
          if (yParam && /^\d{4}$/.test(yParam)) {
            year = yParam;
          }
        } catch {
          // ignore
        }

        if (!carrera) {
          carrera = "Carrera Desconocida";
        }

        // Date extraction
        let fecha = "";
        $("p, li, div, td, span").each((_i, el) => {
          if (fecha) return;
          const text = $(el).text().trim();
          const m = text.match(/(?:Date:\s*)?(\d{2})\.(\d{2})\.(\d{4})/i);
          if (m) {
            fecha = `${m[3]}-${m[2]}-${m[1]}`; // YYYY-MM-DD
          }
        });

        if (!fecha) {
          const today = new Date();
          const dd = String(today.getDate()).padStart(2, "0");
          const mm = String(today.getMonth() + 1).padStart(2, "0");
          const yyyy = today.getFullYear();
          fecha = `${yyyy}-${mm}-${dd}`;
        }

        let outputFecha = fecha;
        if (fecha.includes("-")) {
          const parts = fecha.split("-");
          if (parts.length === 3) {
            outputFecha = `${parts[2]}/${parts[1]}/${parts[0]}`;
          }
        }

        const rows: Array<{ pos: string; riderName: string; teamName: string; uciPoints: string }> = [];
        const tabulatedLines: string[] = [];

        $("table").each((_tblIdx, tblEl) => {
          const table = $(tblEl);
          let uciColIdx = -1;

          table.find("th").each((hIdx, thEl) => {
            const hText = $(thEl).text().trim().toUpperCase();
            if (hText.includes("UCI")) {
              uciColIdx = hIdx;
            }
          });

          table.find("tr").each((_trIdx, trEl) => {
            const tr = $(trEl);
            const riderLink = tr.find('a[href^="rider.php?r="]');
            if (riderLink.length > 0) {
              const riderName = riderLink.text().trim();
              const teamLink = tr.find('a[href^="team.php?id="], a[href^="team.php?l="]');
              const teamName = teamLink.length > 0 ? teamLink.text().trim() : "";

              const firstTd = tr.find("td, th").first();
              const pos = firstTd.text().trim();

              const isRetired = ["DNF", "DNS", "OTL", "DSQ", "OOT"].includes(pos.toUpperCase());
              const isValidPos = /^\d+$/.test(pos) || isRetired;

              if (isValidPos && riderName) {
                let uciPoints = "";
                const tds = tr.find("td");

                if (uciColIdx !== -1 && uciColIdx < tds.length) {
                  uciPoints = $(tds[uciColIdx]).text().trim();
                } else {
                  let teamIdx = -1;
                  tds.each((cIdx, tdEl) => {
                    if ($(tdEl).find('a[href^="team.php?id="], a[href^="team.php?l="]').length > 0) {
                      teamIdx = cIdx;
                    }
                  });

                  if (teamIdx !== -1) {
                    for (let cIdx = teamIdx + 1; cIdx < tds.length; cIdx++) {
                      const val = $(tds[cIdx]).text().trim();
                      if (/^\d+(\.\d+)?$/.test(val)) {
                        uciPoints = val;
                      }
                    }
                  }
                }

                const cleanRider = riderName.replace(/\s+\(.*?\)$/, "").trim();
                const cleanTeam = teamName.replace(/\s+\(.*?\)$/, "").trim();

                rows.push({
                  pos,
                  riderName: cleanRider,
                  teamName: cleanTeam,
                  uciPoints: uciPoints || "",
                });

                tabulatedLines.push(
                  `${outputFecha}\t${carrera}\t${tipo}\t${etapa}\t${pos}\t\t\t${cleanRider}\t${cleanTeam}\t${uciPoints}`
                );
              }
            }
          });
        });

        return res.json({
          success: true,
          carrera,
          etapa,
          tipo,
          fecha,
          year,
          tabulatedData: tabulatedLines.join("\n"),
          rowsCount: rows.length,
        });
      } catch (error: any) {
        console.error("[FirstCycling Scraper] Error scraping URL:", error?.message || error);
        const status = error?.message?.includes("no permitido") || error?.message?.includes("inválid")
          ? 400
          : 502;
        return res.status(status).json({
          success: false,
          error: error?.message || "Error al raspar la página de FirstCycling.",
        });
      }
    }
  );

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware setup for development, otherwise serve static files
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });

    // Vite 6 still injects /@vite/client even with hmr:false & ws:false, which tries to open
    // an unreachable WebSocket on port 24678 behind reverse proxies. Serve a lightweight
    // spec-compatible shim (CSS style injection + no-op HMR context) with zero WebSocket traffic.
    app.get("/@vite/client", (_req, res) => {
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.send(`
const sheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
const cspNonce = "document" in globalThis ? document.querySelector("meta[property=csp-nonce]")?.nonce : undefined;
let lastInsertedStyle;
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (cspNonce) style.setAttribute("nonce", cspNonce);
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
