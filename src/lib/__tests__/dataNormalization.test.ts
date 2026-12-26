import { describe, expect, it } from "vitest";
import {
  cleanString,
  extractFirstCyclingId,
  normalizeCarreraRow,
  normalizeCiclistaRow,
  normalizeEleccionRow,
  normalizeEquipoRow,
  normalizePuntoRow,
  normalizeResultadoRow,
  normalizeSeasonDataset,
  parseNumericValue,
} from "../dataNormalization";

describe("dataNormalization", () => {
  it("strips zero-width chars, NBSP, and collapses whitespace", () => {
    expect(cleanString("  Tadej\u200B\u00A0  Pogačar \uFEFF ")).toBe("Tadej Pogačar");
    expect(cleanString(null)).toBe("");
    expect(cleanString(undefined)).toBe("");
  });

  it("parses Spanish and international numbers safely", () => {
    expect(parseNumericValue(120)).toBe(120);
    expect(parseNumericValue("12,5")).toBe(12.5);
    expect(parseNumericValue("1.250,5")).toBe(1250.5);
    expect(parseNumericValue("42.75")).toBe(42.75);
    expect(parseNumericValue("no-num")).toBeNull();
    expect(parseNumericValue("")).toBeNull();
  });

  it("extracts FirstCycling rider IDs and portrait URLs", () => {
    expect(extractFirstCyclingId("https://firstcycling.com/rider.php?r=44097")).toEqual({
      fcId: "44097",
      foto: "https://firstcycling.com/img/riders/44097.jpg",
    });
    expect(extractFirstCyclingId("https://example.com/rider/123")).toEqual({
      fcId: "",
      foto: "",
    });
  });

  it("normalizes equipo, carrera, ciclista, punto, eleccion, and resultado rows", () => {
    expect(
      normalizeEquipoRow({
        "EQUIPO COMPLETO": "UAE Team Emirates XRG",
        "EQUIPO BREVE": "UAD",
      })
    ).toEqual({
      full: "UAE Team Emirates XRG",
      fullLower: "uae team emirates xrg",
      breve: "UAD",
    });

    expect(
      normalizeCarreraRow({
        Carrera: "Tour de France",
        Categoría: "WT.A",
        Fecha: "05/07/2026",
      })
    ).toEqual({
      carrera: "Tour de France",
      categoria: "WT.A",
      fecha: "05/07/2026",
      fechaIso: "2026-07-05",
    });

    const ciclista = normalizeCiclistaRow({
      Ciclista: "Tadej Pogacar",
      País: "SLO",
      Equipo: "UAE Team Emirates XRG",
      URL: "https://firstcycling.com/rider.php?r=44097",
    });
    expect(ciclista?.fcId).toBe("44097");
    expect(ciclista?.pais).toBe("SLO");

    const punto = normalizePuntoRow({
      Categoría: "WT.A",
      Tipo: "Etapa",
      Posición: "1",
      Puntos: "50,5",
    });
    expect(punto).toEqual({
      categoria: "WT.A",
      tipo: "Etapa",
      posicion: "1",
      puntos: 50.5,
    });

    const eleccion = normalizeEleccionRow(
      {
        Ciclista: "Tadej Pogacar",
        Nombre_TG: "@david",
        Nombre_Equipo: "Escuadra Norte",
        Edad: "27",
        Ronda: "1",
        País: "SLO",
      },
      0,
      10
    );
    expect(eleccion).toMatchObject({
      ciclista: "Tadej Pogacar",
      jugador: "@david",
      nombreEquipo: "Escuadra Norte",
      edad: 27,
      ronda: "01",
      rondaNum: 1,
      pickIndex: 1,
    });

    const resultado = normalizeResultadoRow({
      Fecha: "14/07/2026",
      Carrera: "Tour de France",
      Tipo: "Etapa",
      Etapa: "10",
      Posición: "1",
      Nacido: "1998",
      Ciclista: "Tadej Pogacar",
      Equipo: "UAE Team Emirates XRG",
      País: "SLO",
    });
    expect(resultado).toMatchObject({
      fechaIso: "2026-07-14",
      posicionNum: 1,
      nacidoNum: 1998,
    });
  });

  it("infers round numbers and filters empty/invalid rows in normalizeSeasonDataset", () => {
    const dataset = normalizeSeasonDataset({
      equipos: [{ "EQUIPO COMPLETO": "Visma", "EQUIPO BREVE": "TVL" }, {}],
      carreras: [{ Carrera: "Milano-Sanremo", Categoría: "WT.B", Fecha: "21/03/2026" }],
      ciclistas: [{ Ciclista: "Jonas Vingegaard", Pais: "DEN", Equipo: "Visma" }],
      elecciones: [
        { Ciclista: "Rider A", Jugador: "M1", Nombre_Equipo: "Team 1" },
        { Ciclista: "Rider B", Jugador: "M2", Nombre_Equipo: "Team 2" },
        { Ciclista: "Rider C", Jugador: "M2", Nombre_Equipo: "Team 2" },
        { Ciclista: "Rider D", Jugador: "M1", Nombre_Equipo: "Team 1" },
      ],
      puntos: [{ Categoría: "WT.B", Tipo: "General", Posición: "1", Puntos: "100" }],
      resultados: [
        { Fecha: "21/03/2026", Carrera: "Milano-Sanremo", Tipo: "General", Posición: "1", Ciclista: "Rider A" },
        { Fecha: "21/03/2026", Carrera: "", Tipo: "General", Posición: "1", Ciclista: "Rider B" },
      ],
    });

    expect(dataset.equipos).toHaveLength(1);
    expect(dataset.elecciones).toHaveLength(4);
    expect(dataset.elecciones[0].ronda).toBe("01");
    expect(dataset.elecciones[2].ronda).toBe("02");
    expect(dataset.resultados).toHaveLength(1);
  });
});
