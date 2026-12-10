-- RN-14 revisada (2026-12-09, pedido do Eduardo): remédio pode ser excluído, com
-- confirmação na tela. Quem pode alterar pode excluir: o idoso e o cuidador ativo.
-- Parar continua existindo (`ativo = false`) para quem quer só suspender.
grant delete on table public.medicamentos to authenticated;

create policy medicamentos_delete on public.medicamentos for delete to authenticated
  using (public.sou_o_idoso(idoso_id) or public.tem_vinculo_ativo(idoso_id));
