-- Cenario fiscal do OMIE por cliente.
--
-- A pedreira passou a ter mais de um cenario fiscal no OMIE: alem do padrao, um "Venda
-- Concessionaria", e TODA nota emitida para a concessionaria tem de sair nele. O pedido de
-- venda aceita o cenario em `cabecalho.codigo_cenario_impostos` (sem ele, o OMIE usa o
-- padrao), entao a configuracao mora no cadastro do cliente, aba Comercial.
--
-- Guarda o que foi digitado: o codigo do cenario (`nCodigo` do OMIE) ou o NOME dele. O
-- `omie-sync` troca o nome pelo codigo na hora do envio (`_shared/omie-tax-scenario.ts`).
-- Nulo = cenario padrao, o comportamento de sempre.
--
-- Viaja como parte do bloco comercial do cliente (dono: a balanca principal de precos, ver
-- 202608280001_customer_commercial_master.sql): o cenario decide os impostos da NF, entao
-- nao pode valer numa balanca e nao em outra.

alter table public.customers
  add column if not exists omie_tax_scenario text;

comment on column public.customers.omie_tax_scenario is
  'Cenario fiscal do OMIE das vendas deste cliente: codigo (nCodigo) ou nome do cenario, ex.: Venda Concessionaria. Vai em cabecalho.codigo_cenario_impostos do pedido de venda. Nulo = cenario padrao.';
