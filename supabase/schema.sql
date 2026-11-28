-- Risalud · solicitudes de cita y panel profesional
-- Autorice al personal por separado en la consola privada.

create schema if not exists private;

create table if not exists private.clinic_staff (
  email text primary key check (email = lower(email) and char_length(email) between 5 and 254),
  nombre text not null check (char_length(nombre) between 2 and 120),
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function private.is_clinic_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and coalesce((select auth.jwt()->>'is_anonymous')::boolean, false) is false
    and exists (
      select 1
      from private.clinic_staff s
      where s.activo
        and s.email = lower(coalesce((select auth.jwt()->>'email'), ''))
    );
$$;

revoke all on function private.is_clinic_staff() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_clinic_staff() to authenticated;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  nombre text not null check (char_length(btrim(nombre)) between 2 and 120),
  telefono text not null check (char_length(telefono) between 7 and 30),
  servicio text not null check (servicio in (
    'Primera valoración', 'Odontología general', 'Ortodoncia', 'Limpieza dental',
    'Restauraciones', 'Estética dental', 'Extracciones'
  )),
  tipo text not null default 'nueva' check (tipo in ('nueva', 'cambio')),
  fecha_actual date,
  dia text not null check (char_length(dia) between 2 and 30),
  horario text not null check (char_length(horario) between 2 and 40),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'contactada', 'confirmada', 'atendida', 'cancelada')),
  fecha_confirmada timestamptz,
  notas text check (notas is null or char_length(notas) <= 1000),
  updated_by uuid references auth.users(id),
  origen text not null default 'formulario-web' check (origen = 'formulario-web'),
  constraint cambio_requiere_fecha check (tipo = 'nueva' or fecha_actual is not null)
);

-- Compatibilidad con las solicitudes guardadas por la primera versión.
alter table public.leads
  add column if not exists tipo text not null default 'nueva',
  add column if not exists fecha_actual date,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists estado text not null default 'pendiente'
    check (estado in ('pendiente','contactada','confirmada','atendida','cancelada')),
  add column if not exists fecha_confirmada timestamptz,
  add column if not exists notas text check (char_length(notas) <= 1000),
  add column if not exists updated_by uuid references auth.users(id);

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='leads' and column_name='atendido') then
    update public.leads set estado='atendida' where atendido and estado='pendiente' and updated_by is null;
  end if;
end;
$$;

drop policy if exists "web puede insertar" on public.leads;

create or replace function private.set_lead_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  new.updated_by = (select auth.uid());
  return new;
end;
$$;

drop trigger if exists leads_set_audit_fields on public.leads;
create trigger leads_set_audit_fields
before update on public.leads
for each row execute function private.set_lead_audit_fields();

alter table public.leads enable row level security;

drop policy if exists "web puede insertar solicitudes" on public.leads;
create policy "web puede insertar solicitudes"
  on public.leads for insert to anon
  with check (
    estado = 'pendiente'
    and fecha_confirmada is null
    and notas is null
    and updated_by is null
  );

drop policy if exists "personal puede revisar solicitudes" on public.leads;
create policy "personal puede revisar solicitudes"
  on public.leads for select to authenticated
  using ((select private.is_clinic_staff()));

drop policy if exists "personal puede actualizar solicitudes" on public.leads;
create policy "personal puede actualizar solicitudes"
  on public.leads for update to authenticated
  using ((select private.is_clinic_staff()))
  with check ((select private.is_clinic_staff()));

revoke all on public.leads from anon, authenticated;
grant insert (nombre, telefono, servicio, tipo, fecha_actual, dia, horario) on public.leads to anon;
grant select, update (estado, fecha_confirmada, notas) on public.leads to authenticated;
grant usage on schema public to anon, authenticated;

create index if not exists leads_estado_created_idx on public.leads (estado, created_at desc);
create index if not exists leads_created_idx on public.leads (created_at desc);

comment on table public.leads is 'Solicitudes de cita de Risalud. Acceso de lectura restringido al personal autorizado.';
