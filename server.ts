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

  // AI narrative generation endpoint (admin-only, rate-limited)
  app.post(
    "/api/generate-narrative",
    narrativeRateLimit,
    requireAdminAuth,
    async (req, res) => {
      const {
        raceName,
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

      try {
        console.log(`[AI Narrative] Generating summary for race: ${cleanRaceName}`);

        const promptString = `Redacta una crónica periodística deportiva de ciclismo muy emocionante, completa, analítica y profesional en español para la carrera "${cleanRaceName}".

Aquí tienes los datos reales de la carrera del juego fantasy para que los analices estructuradamente con lujo de detalle:

1. CLASIFICACIÓN DE EQUIPOS (Márgenes de puntos y posiciones):
${safeJsonSection(teamsData, 25_000)}

2. DESGLOSE DE ETAPAS / CLASIFICACIONES CLAVE (Rendimiento destacado):
${safeJsonSection(stagesData, 25_000)}

3. ESTADÍSTICAS AVANZADAS Y RACHAS DE MANAGERS:
${safeJsonSection(streaksAndStatsData, 20_000)}

4. RENDIMIENTO DEL DRAFT (Éxitos rotundos vs. Desilusiones del presupuesto):
${safeJsonSection(draftPicksData, 20_000)}

5. CICLISTAS RETIRADOS (Abandonos dolorosos que han perjudicado a los managers):
${safeJsonSection(retiredData, 15_000)}

Instrucciones de formato e identidad:
- IMPORTANTE: En toda tu redacción, los nombres de los equipos/mánagers deben indicarse siempre exactamente en el formato "Equipo [#Orden]" (ej: El Gallo [#05]), y los ciclistas deben indicarse exactamente como "Ciclista <Ronda> (Equipo)" (ej: Tadej Pogacar <01> (El Gallo [#05])). No los abrevies ni alteres este formato en ningún sitio.
- Usa un lenguaje periodístico deportivo vibrante, ameno, ingenioso y de gran calidad literaria (estilo crónica de Marca o El País).
- Comienza con un TÍTULO llamativo e inspirador destacado en negrita o encabezado de Markdown (ej: "# Épica en las carreteras: El reinado de...").
- Organiza el artículo en secciones lógicas utilizando subtítulos en Markdown:
  - "## Batalla de managers en el Fantasy" (comenta el podio y la lucha cerrada)
  - "## Consistencia, Rachas y Sequías" (analiza detalladamente quién puntuó en todas las etapas, rachas, y quién sufre sequías de puntos según los datos facilitados)
  - "## El Mercado del Draft: Chollos y Decepciones" (menciona con nombres y apellidos a los ciclistas que fueron "chollos" tardíos y a las grandes desilusiones de rondas altas)
  - "## El Drama de los Abandonos" (destaca cómo impactaron las bajas en las filas de los mánagers)
- Destaca cómo los abandonos y las elecciones del draft impactaron las posibilidades de los mánagers.
- No inventes datos que contradigan los proporcionados. Céntrate en dar narrativa, carácter y alma a estas estadísticas detalladas para que parezca escrito por un analista técnico de primer nivel.`;

        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: promptString,
          config: {
            systemInstruction:
              "Eres un redactor deportivo experto en ciclismo profesional, especialista en análisis estadístico y cronista oficial del Fantasy Ciclismo HLG. Redactas crónicas espectaculares, rigurosas con los datos de rachas, draft y abandonos proporcionados, pero con un estilo literario apasionante, agudo y lleno de metáforas del pelotón. Tu respuesta debe ser exclusivamente en formato Markdown.",
          },
        });

        const text = response.text;
        if (!text) {
          throw new Error("El modelo no devolvió contenido.");
        }

        return res.json({ narrative: text });
      } catch (error: any) {
        console.error("[AI Narrative] Error generating narrative:", error);
        return res.status(500).json({
          error: "Hubo un error al generar la narrativa con IA. Revisa la configuración e inténtalo de nuevo.",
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
      server: { middlewareMode: true },
      appType: "spa",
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
