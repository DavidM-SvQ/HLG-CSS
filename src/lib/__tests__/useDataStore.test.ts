import { describe, expect, it } from "vitest";
import {
  isLegacyOwnerSeason,
  parseSeasonConfigFromData,
  resolveRealtimeFileKey,
} from "../stores/useDataStore";
import type { SeasonOption } from "../types";

const SAMPLE_OPTIONS: SeasonOption[] = [
  { id: "2026", label: "Temporada 2026 (En curso)", visible: true },
  { id: "2027", label: "Temporada 2027 (Histórico)", visible: true },
];

describe("useDataStore season & realtime helpers", () => {
  it("identifies legacy 2026 season accurately while isolating newer seasons", () => {
    expect(isLegacyOwnerSeason("2026", SAMPLE_OPTIONS, "2026")).toBe(true);
    expect(isLegacyOwnerSeason("2027", SAMPLE_OPTIONS, "2026")).toBe(false);
  });

  it("maps Realtime global_files IDs strictly to the selected season", () => {
    // Global config always resolves
    expect(resolveRealtimeFileKey("configuracion", "2026", SAMPLE_OPTIONS, "2026")).toBe(
      "configuracion"
    );
    expect(resolveRealtimeFileKey("configuracion", "2027", SAMPLE_OPTIONS, "2026")).toBe(
      "configuracion"
    );

    // Chunk rows are always ignored
    expect(
      resolveRealtimeFileKey("2026_resultados__chunk_0", "2026", SAMPLE_OPTIONS, "2026")
    ).toBeNull();

    // Season-prefixed and legacy IDs resolve for 2026
    expect(resolveRealtimeFileKey("2026_resultados", "2026", SAMPLE_OPTIONS, "2026")).toBe(
      "resultados"
    );
    expect(resolveRealtimeFileKey("resultados", "2026", SAMPLE_OPTIONS, "2026")).toBe(
      "resultados"
    );

    // Cross-season updates are ignored
    expect(resolveRealtimeFileKey("2027_resultados", "2026", SAMPLE_OPTIONS, "2026")).toBeNull();
    expect(resolveRealtimeFileKey("2026_resultados", "2027", SAMPLE_OPTIONS, "2026")).toBeNull();
    expect(resolveRealtimeFileKey("resultados", "2027", SAMPLE_OPTIONS, "2026")).toBeNull();
    expect(resolveRealtimeFileKey("2027_startlist", "2027", SAMPLE_OPTIONS, "2026")).toBe(
      "startlist"
    );
  });

  it("parses season configuration options cleanly", () => {
    const parsed = parseSeasonConfigFromData([
      { key: "active_season", value: "2026" },
      {
        key: "season_options",
        value: JSON.stringify([
          { id: "2026", label: "2026 Actual", visible: true },
          { id: "2025", label: "2025 Archivo", visible: false },
        ]),
      },
    ]);

    expect(parsed.activeSeason).toBe("2026");
    expect(parsed.availableSeasons).toEqual(["2026", "2025"]);
    expect(parsed.seasonOptions).toEqual([
      { id: "2026", label: "2026 Actual", visible: true },
      { id: "2025", label: "2025 Archivo", visible: false },
    ]);
  });
});
