import { describe, expect, it } from "vitest";

import {
  extractOmieTaxScenarioRows,
  parseOmieTaxScenarioCode,
  pickOmieTaxScenarioCode
} from "./omie-tax-scenario.ts";

describe("cenario fiscal do OMIE", () => {
  const listing = {
    nPagina: 1,
    nTotPaginas: 1,
    cenariosEncontrados: [
      { nCodigo: 100, cNome: "Padrão", padrao: true, inativo: "N" },
      { nCodigo: 200, cNome: "Venda Concessionária", inativo: "N" },
      { nCodigo: 300, cNome: "Venda Concessionária Antigo", inativo: "N" },
      { nCodigo: 400, cNome: "Venda", inativo: "S" }
    ]
  };

  it("codigo digitado vai direto, sem consultar o OMIE", () => {
    expect(parseOmieTaxScenarioCode(" 152055 ")).toBe(152055);
    expect(parseOmieTaxScenarioCode("Venda Concessionaria")).toBeNull();
    expect(parseOmieTaxScenarioCode("")).toBeNull();
    expect(parseOmieTaxScenarioCode("0")).toBeNull();
  });

  it("acha o cenario pelo nome, sem ligar para acento ou caixa", () => {
    const rows = extractOmieTaxScenarioRows(listing);
    expect(rows).toHaveLength(4);
    expect(pickOmieTaxScenarioCode(rows, "Venda Concessionaria")).toBe(200);
    expect(pickOmieTaxScenarioCode(rows, "  venda   CONCESSIONÁRIA ")).toBe(200);
  });

  it("nome parecido nao serve: so o nome exato", () => {
    const rows = extractOmieTaxScenarioRows(listing);
    expect(pickOmieTaxScenarioCode(rows, "Concessionaria")).toBeNull();
    expect(pickOmieTaxScenarioCode(rows, "Venda Conc")).toBeNull();
  });

  it("dois cenarios ativos com o mesmo nome: nao escolhe nenhum", () => {
    const rows = extractOmieTaxScenarioRows({
      cenariosEncontrados: [
        { nCodigo: 1, cNome: "Venda Concessionaria", inativo: "N" },
        { nCodigo: 2, cNome: "Venda Concessionária", inativo: "N" }
      ]
    });
    expect(pickOmieTaxScenarioCode(rows, "Venda Concessionaria")).toBeNull();
  });

  it("ativo ganha do inativo de mesmo nome", () => {
    const rows = extractOmieTaxScenarioRows({
      cenariosEncontrados: [
        { nCodigo: 1, cNome: "Venda Concessionaria", inativo: "S" },
        { nCodigo: 2, cNome: "Venda Concessionaria", inativo: "N" }
      ]
    });
    expect(pickOmieTaxScenarioCode(rows, "Venda Concessionaria")).toBe(2);
  });

  it("resposta estranha vira lista vazia", () => {
    expect(extractOmieTaxScenarioRows(null)).toEqual([]);
    expect(extractOmieTaxScenarioRows({ faultstring: "x" })).toEqual([]);
  });
});
