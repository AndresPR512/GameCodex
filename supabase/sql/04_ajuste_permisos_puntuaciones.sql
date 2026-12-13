-- GameCodex | Leaderboard | 04: ajuste de permisos de la tabla pública.
-- Documenta un cambio YA APLICADO en el proyecto remoto (no hace falta repetirlo).
-- En una instalación nueva se ejecuta antes de 90_verificar_permisos.sql.
--
-- Los privilegios por defecto de Supabase dejan a service_role modificar y
-- borrar puntuaciones. El ranking solo necesita leer e insertar.
-- Idempotente: revocar algo que ya no está concedido no produce error.
begin;

revoke update, delete, truncate
on table public.trivia_puntuaciones
from service_role;

commit;
