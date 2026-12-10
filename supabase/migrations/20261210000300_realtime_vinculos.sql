-- Fase 1, task 1.4.1: o idoso recebe o pedido de vínculo na hora (RN-09).
-- O Realtime respeita as policies de `vinculos`: cada um só recebe as próprias linhas.
alter publication supabase_realtime add table public.vinculos;
