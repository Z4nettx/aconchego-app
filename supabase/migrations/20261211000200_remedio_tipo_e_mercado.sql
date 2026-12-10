-- Revisão visual da 2A: remédio com tipo, quantidade e massa (RN-13) e conta de mercado (RN-73).

create type public.tipo_remedio as enum ('comprimido', 'gotas', 'po');

alter table public.medicamentos
  add column tipo public.tipo_remedio,
  -- Comprimidos, gotas ou medidas de pó por dose. Meio comprimido é 0.5.
  add column quantidade numeric(6, 2) check (quantidade > 0 and quantidade <= 1000),
  add column massa_mg integer check (massa_mg > 0 and massa_mg <= 100000),
  alter column dosagem drop not null,
  -- Remédio novo tem tipo e quantidade; o antigo continua com o texto de dosagem.
  add constraint medicamentos_dose_informada
    check ((tipo is not null and quantidade is not null) or dosagem is not null),
  add constraint medicamentos_massa_so_comprimido
    check (massa_mg is null or tipo = 'comprimido');

alter type public.categoria_fatura add value 'mercado' before 'moradia';
