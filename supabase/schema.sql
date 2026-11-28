-- Risalud · tabla de solicitudes de cita (formulario web)
-- Ejecutar una sola vez en Supabase: SQL Editor → New query → pegar → Run.

create table if not exists public.leads (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nombre     text not null check (char_length(nombre) between 2 and 120),
  telefono   text check (telefono is null or char_length(telefono) <= 30),
  servicio   text check (servicio is null or char_length(servicio) <= 60),
  dia        text check (dia is null or char_length(dia) <= 30),
  horario    text check (horario is null or char_length(horario) <= 40),
  origen     text not null default 'formulario-web',
  atendido   boolean not null default false
);

-- Seguridad: nadie puede leer, editar ni borrar desde la web.
-- Solo se permite INSERTAR. Tú ves los datos en el panel de Supabase (Table Editor).
alter table public.leads enable row level security;

drop policy if exists "web puede insertar" on public.leads;
create policy "web puede insertar"
  on public.leads
  for insert
  to anon
  with check (true);

revoke all on public.leads from anon, authenticated;
grant insert on public.leads to anon;

-- También actualiza instalaciones previas. Ejecutar antes de activar el formulario directo.
alter table public.leads
  add column if not exists tipo text not null default 'nueva' check (tipo in ('nueva','cambio')),
  add column if not exists fecha_actual date;
