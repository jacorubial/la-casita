-- La Casita, segunda parte: álbum de fotos, visitas y avisos al celu.
-- Pegar todo esto UNA vez en Supabase > SQL Editor > Run (después de base.sql).
-- Solo crea cosas que empiezan con "casita". Se puede volver a correr sin perder datos.

create extension if not exists pg_net;
create extension if not exists pg_cron;

alter table public.casitas add column if not exists visita text unique;
create table if not exists public.casitas_fotos (
  casa text not null references public.casitas(codigo) on delete cascade, id text not null, img text not null,
  creada timestamptz not null default now(), primary key (casa, id));
create table if not exists public.casitas_avisos (
  casa text not null references public.casitas(codigo) on delete cascade, destino text not null, quien text, clave text not null,
  permisos jsonb not null, huso int not null default 0, perro timestamptz, nota bigint not null default 0, primary key (casa, destino));
-- ultimo: último aviso; dia: último día que ya tuvo su aviso diario; pedido: para saber si el aviso salió bien
alter table public.casitas_avisos add column if not exists ultimo timestamptz, add column if not exists dia text, add column if not exists pedido bigint;
alter table public.casitas_fotos enable row level security;
alter table public.casitas_avisos enable row level security;
revoke all on public.casitas_fotos, public.casitas_avisos from anon, authenticated;

create or replace function public.casita_h(p text) returns text language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;

-- ---------- álbum ----------
create or replace function public.casita_foto_guardar(p_codigo text, p_id text, p_img text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare h text := public.casita_h(p_codigo);
begin
  perform 1 from public.casitas where codigo = h for update; if not found then return false; end if;
  if length(p_id) > 24 or length(p_img) > 140000 or p_img !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' then raise exception 'foto invalida'; end if;
  if (select count(*) from public.casitas_fotos where casa = h) >= 80 then raise exception 'album lleno'; end if;
  insert into public.casitas_fotos (casa, id, img) values (h, p_id, p_img) on conflict do nothing; return true;
end $$;
create or replace function public.casita_foto_borrar(p_codigo text, p_id text) returns void
language sql security definer set search_path = '' as
$$ delete from public.casitas_fotos where casa = public.casita_h(p_codigo) and id = p_id $$;
create or replace function public.casita_fotos_ver(p_codigo text, p_ids text[]) returns jsonb
language sql stable security definer set search_path = '' as
$$ select coalesce(jsonb_object_agg(id, img), '{}') from public.casitas_fotos where casa = public.casita_h(p_codigo) and id = any(p_ids[1:12]) $$;

-- ---------- visitas: un link aparte que solo deja mirar ----------
create or replace function public.casita_visita_link(p_codigo text) returns text
language plpgsql security definer set search_path = '' as $$
declare r text;
begin
  update public.casitas set visita = coalesce(visita, replace(gen_random_uuid()::text, '-', '')) where codigo = public.casita_h(p_codigo) returning visita into r; return r;
end $$;
create or replace function public.casita_visitar(p_visita text, p_version bigint) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('version', c.version, 'monedas', 0, 'ahora', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'datos', case when c.version = p_version then null else
      (select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each(c.datos) e where e.key ~ '^(m:|w:|p:|j:|c:)' or e.key in ('meta', 'amp', 'cl', 'fe')) end)
  from public.casitas c where c.visita = p_visita and length(p_visita) = 32
$$;
-- la visita solo ve las fotos que están colgadas en la pared
create or replace function public.casita_visita_fotos(p_visita text, p_ids text[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(f.id, f.img), '{}') from public.casitas c join public.casitas_fotos f on f.casa = c.codigo
  where c.visita = p_visita and f.id = any(p_ids[1:12]) and exists (select 1 from jsonb_each(c.datos) e where e.key like 'm:%' and e.value->>'foto' = f.id)
$$;

-- ---------- avisos al celu ----------
-- El celu firma por adelantado un permiso para cada día; acá solo se usa el que corresponde. El aviso va vacío: el texto lo arma el celu.
create or replace function public.casita_avisar(p_codigo text, p_destino text, p_clave text, p_permisos jsonb, p_quien text, p_huso int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare h text := public.casita_h(p_codigo);
begin
  perform 1 from public.casitas where codigo = h for update; if not found then return false; end if;
  if p_permisos is null then delete from public.casitas_avisos where casa = h and destino = p_destino; return true; end if;
  if length(p_destino) > 1000 or p_destino !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/[^[:space:]]+$'
    or length(p_clave) not between 80 and 100 or p_clave !~ '^[A-Za-z0-9_-]+$' or length(p_permisos::text) > 40000 or jsonb_typeof(p_permisos) <> 'object' or length(p_quien) > 40
    or exists (select 1 from jsonb_each_text(p_permisos) t where length(t.value) not between 60 and 700 or t.value !~ '^[A-Za-z0-9_.-]+$') then raise exception 'datos invalidos'; end if;
  if (select count(*) from public.casitas_avisos where casa = h and destino <> p_destino) >= 8 then raise exception 'demasiados dispositivos'; end if;
  insert into public.casitas_avisos (casa, destino, quien, clave, permisos, huso, nota)
  values (h, p_destino, p_quien, p_clave, p_permisos, greatest(-840, least(840, coalesce(p_huso, 0))), (extract(epoch from now()) * 1000)::bigint)
  on conflict (casa, destino) do update set quien = excluded.quien, clave = excluded.clave, permisos = excluded.permisos, huso = excluded.huso;
  return true;
end $$;
create or replace function public.casita_empujar(a public.casitas_avisos) returns void
language plpgsql security definer set search_path = '' as $$
declare p text := a.permisos->>to_char(now() at time zone 'utc', 'YYYYMMDD'); q bigint;
begin
  if p is not null then
    q := net.http_post(url := a.destino, body := null, headers := jsonb_build_object('Content-Type', 'application/json', 'TTL', '14400', 'Urgency', 'normal', 'Authorization', 'vapid t=' || p || ', k=' || a.clave));
    update public.casitas_avisos set ultimo = now(), pedido = q where casa = a.casa and destino = a.destino;
  end if;
end $$;
create or replace function public.casita_aviso_probar(p_codigo text, p_destino text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare a public.casitas_avisos;
begin
  select * into a from public.casitas_avisos where casa = public.casita_h(p_codigo) and destino = p_destino; if not found then return false; end if;
  if a.ultimo > now() - interval '5 seconds' then return true; end if;
  perform public.casita_empujar(a); return true;
end $$;
-- qué contestó Google o Apple al último aviso de este dispositivo (201 = salió bien; null = todavía no contestó)
create or replace function public.casita_aviso_estado(p_codigo text, p_destino text) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(r.status_code, case when r.error_msg is not null or r.timed_out then 0 end) from public.casitas_avisos a join net._http_response r on r.id = a.pedido
  where a.casa = public.casita_h(p_codigo) and a.destino = p_destino
$$;
-- cada 10 minutos, de 9 a 22 según la hora de cada uno: notita nueva, barra baja, regalo del día o, si no hubo nada, un saludo
create or replace function public.casita_revisar() returns void
language plpgsql security definer set search_path = '' as $$
declare a public.casitas_avisos; d jsonb; n bigint; mal boolean; ahi timestamp; hora int; hoy text; t timestamptz;
begin
  begin -- los celus que ya no existen se borran solos
    delete from public.casitas_avisos v using net._http_response r where r.id = v.pedido and r.status_code in (404, 410);
  exception when others then null; end;
  for a in select * from public.casitas_avisos loop
    begin
      select datos, tocada into d, t from public.casitas where codigo = a.casa;
      ahi := (now() at time zone 'utc') + make_interval(mins => a.huso); hora := extract(hour from ahi); hoy := to_char(ahi, 'FMYYYY-FMMM-FMDD');
      continue when hora not between 9 and 21;
      select max((e.value->>'t')::numeric)::bigint into n from jsonb_each(d) e where e.key like 'n:%' and e.value->>'q' is distinct from a.quien;
      if n > a.nota then
        update public.casitas_avisos set nota = n where casa = a.casa and destino = a.destino; perform public.casita_empujar(a); continue;
      end if;
      continue when t > now() - interval '30 minutes' or a.ultimo > now() - interval '2 hours';
      select exists (select 1 from jsonb_each(d) e cross join (values ('comida', 16), ('agua', 12), ('limpieza', 48), ('diversion', 14), ('energia', 22), ('paseo', 13)) b(k, h)
        where e.key like 'p:%' and coalesce(e.value->>'dormido', '0') in ('0', 'false')
          and (e.value->'s'->b.k->>0)::numeric - greatest(0, extract(epoch from now()) * 1000 - (e.value->'s'->b.k->>1)::numeric) / 36000 / b.h < 25) into mal;
      if a.dia is distinct from hoy and ((hora >= 10 and d->>('r:' || a.quien) is distinct from hoy) or hora >= 18) then
        update public.casitas_avisos set dia = hoy, perro = case when mal then now() else perro end where casa = a.casa and destino = a.destino; perform public.casita_empujar(a);
      elsif mal and (a.perro is null or a.perro < now() - interval '5 hours') then
        update public.casitas_avisos set perro = now() where casa = a.casa and destino = a.destino; perform public.casita_empujar(a);
      end if;
    exception when others then null; end;
  end loop;
end $$;
select cron.schedule('casita-avisos', '*/10 * * * *', 'select public.casita_revisar()');

revoke all on function public.casita_h(text), public.casita_foto_guardar(text, text, text), public.casita_foto_borrar(text, text), public.casita_fotos_ver(text, text[]), public.casita_visita_link(text), public.casita_visitar(text, bigint), public.casita_visita_fotos(text, text[]), public.casita_avisar(text, text, text, jsonb, text, int), public.casita_empujar(public.casitas_avisos), public.casita_aviso_probar(text, text), public.casita_aviso_estado(text, text), public.casita_revisar() from public, anon, authenticated;
grant execute on function public.casita_foto_guardar(text, text, text), public.casita_foto_borrar(text, text), public.casita_fotos_ver(text, text[]), public.casita_visita_link(text), public.casita_visitar(text, bigint), public.casita_visita_fotos(text, text[]), public.casita_avisar(text, text, text, jsonb, text, int), public.casita_aviso_probar(text, text), public.casita_aviso_estado(text, text) to anon, authenticated;
notify pgrst, 'reload schema';
