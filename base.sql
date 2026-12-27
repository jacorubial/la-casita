-- La Casita: pegar todo esto UNA vez en Supabase > SQL Editor > Run.
-- Solo crea cosas nuevas que empiezan con "casita". No toca ninguna otra tabla.
-- Se puede volver a correr sin perder datos.

create table if not exists public.casitas (
  codigo   text primary key,           -- se guarda el hash, no el código del link
  datos    jsonb  not null default '{}',
  monedas  int    not null default 0,
  version  bigint not null default 1,
  creada   timestamptz not null default now(),
  tocada   timestamptz not null default now()
);
-- Nadie lee ni escribe la tabla directamente: solo por las tres funciones de abajo.
alter table public.casitas enable row level security;
revoke all on public.casitas from anon, authenticated;

create or replace function public.casita_crear(p_codigo text, p_datos jsonb, p_monedas int)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if length(p_codigo) < 16 or jsonb_typeof(p_datos) <> 'object' or length(p_datos::text) > 400000 then
    raise exception 'datos invalidos';
  end if;
  if (select count(*) from public.casitas) >= 30 then raise exception 'no hay mas lugar'; end if;
  insert into public.casitas (codigo, datos, monedas)
  values (encode(sha256(convert_to(p_codigo, 'UTF8')), 'hex'), p_datos, least(greatest(coalesce(p_monedas, 0), 0), 100000))
  on conflict (codigo) do nothing;
  return public.casita_abrir(p_codigo, 0);
end $$;

create or replace function public.casita_abrir(p_codigo text, p_version bigint)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('version', c.version, 'monedas', c.monedas,
    'ahora', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'datos', case when c.version = p_version then null else c.datos end)
  from public.casitas c where c.codigo = encode(sha256(convert_to(p_codigo, 'UTF8')), 'hex')
$$;

-- Junta los cambios en vez de pisar toda la casa: si los dos tocan cosas distintas a la vez, quedan las dos.
create or replace function public.casita_guardar(p_codigo text, p_cambios jsonb, p_monedas int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.casitas; n jsonb; h text := encode(sha256(convert_to(p_codigo, 'UTF8')), 'hex');
begin
  if jsonb_typeof(p_cambios) <> 'object' then raise exception 'datos invalidos'; end if;
  select * into r from public.casitas where codigo = h for update;
  if not found then return null; end if;
  select coalesce(jsonb_object_agg(e.key, e.value), '{}') into n
    from jsonb_each(r.datos || p_cambios) e where e.value <> 'null'::jsonb;
  if length(n::text) > 400000 then raise exception 'la casa esta llena'; end if;
  update public.casitas set datos = n, monedas = greatest(0, r.monedas + coalesce(p_monedas, 0)),
    version = r.version + 1, tocada = now() where codigo = h returning * into r;
  return jsonb_build_object('version', r.version, 'monedas', r.monedas,
    'ahora', (extract(epoch from clock_timestamp()) * 1000)::bigint);
end $$;

revoke all on function public.casita_crear(text, jsonb, int), public.casita_abrir(text, bigint), public.casita_guardar(text, jsonb, int) from public;
grant execute on function public.casita_crear(text, jsonb, int), public.casita_abrir(text, bigint), public.casita_guardar(text, jsonb, int) to anon, authenticated;
notify pgrst, 'reload schema';
