/**
 * Cenario fiscal (cenario de impostos) do OMIE para o pedido de venda.
 *
 * O cadastro do cliente guarda o que o operador digitou na aba Comercial: o CODIGO do
 * cenario (o `nCodigo` do OMIE) ou, o mais comum, o NOME dele como aparece la — ex.:
 * "Venda Concessionaria". O pedido so aceita o codigo, em
 * `cabecalho.codigo_cenario_impostos` (inteiro); sem ele o OMIE usa o cenario padrao.
 *
 * Quem troca o nome pelo codigo e o `omie-sync`, consultando `ListarCenarios`
 * (`/geral/cenarios/`). Esta parte e so a conta pura, para ser testada sem OMIE.
 */

/** Um cenario como a listagem do OMIE devolve (`cenariosEncontrados`). */
export type OmieTaxScenarioRow = {
  code: number;
  name: string;
  inactive: boolean;
};

/** O que foi digitado e so numero: ja e o codigo, nao precisa consultar o OMIE. */
export function parseOmieTaxScenarioCode(value: string | null | undefined): number | null {
  const text = typeof value === "string" ? value.trim() : "";
  if (!/^\d+$/.test(text)) return null;
  const code = Number(text);
  return Number.isSafeInteger(code) && code > 0 ? code : null;
}

/**
 * Nome comparavel: sem acento, sem caixa e com os espacos juntados. "Venda Concessionária"
 * e "venda  concessionaria" sao o mesmo cenario — ninguem deve ver a NF sair no cenario
 * errado por causa de um acento.
 */
export function canonicalOmieTaxScenarioName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Le a resposta do `ListarCenarios` sem depender de o OMIE manter a chave da lista. */
export function extractOmieTaxScenarioRows(response: unknown): OmieTaxScenarioRow[] {
  if (!response || typeof response !== "object") return [];
  const record = response as Record<string, unknown>;
  const list = Array.isArray(record.cenariosEncontrados)
    ? record.cenariosEncontrados
    : Object.values(record).find((value) => Array.isArray(value));
  if (!Array.isArray(list)) return [];
  const rows: OmieTaxScenarioRow[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const code = Number(item.nCodigo ?? item.codigo_cenario ?? item.codigo);
    const name = String(item.cNome ?? item.nome ?? item.descricao ?? "").trim();
    if (!Number.isSafeInteger(code) || code <= 0 || name.length === 0) continue;
    rows.push({ code, name, inactive: String(item.inativo ?? "N").toUpperCase() === "S" });
  }
  return rows;
}

/**
 * O codigo do cenario com este nome, ou `null` quando nao ha um so que sirva.
 *
 * Nome exato (depois de tirar acento e caixa) e a unica regra: "contem" acharia
 * "Venda" dentro de "Venda Concessionaria" e mandaria a nota no cenario errado. Cenario
 * inativo so entra se for o unico com o nome. Dois ativos com o mesmo nome e ambiguidade:
 * melhor parar e pedir o codigo do que escolher um.
 */
export function pickOmieTaxScenarioCode(rows: OmieTaxScenarioRow[], wanted: string): number | null {
  const key = canonicalOmieTaxScenarioName(wanted);
  if (key.length === 0) return null;
  const matches = rows.filter((row) => canonicalOmieTaxScenarioName(row.name) === key);
  const active = matches.filter((row) => !row.inactive);
  const candidates = active.length > 0 ? active : matches;
  const codes = [...new Set(candidates.map((row) => row.code))];
  return codes.length === 1 ? codes[0] : null;
}
