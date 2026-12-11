-- QuacksAndMarks: cuentas, amigos y reto diario.
-- Se ejecuta una vez en el SQL Editor del proyecto de Supabase (el mismo que usa Patagenda).
-- Todo lleva el prefijo qm_ para no mezclarse con las tablas de Patagenda.
-- Se puede volver a ejecutar sin perder datos (usa "if not exists" y "create or replace").
--
-- Seguridad: las tablas tienen RLS activado y ninguna política, así que nadie puede leerlas ni
-- escribirlas directamente. Todo pasa por las funciones de abajo, que solo pueden llamar los
-- usuarios con sesión iniciada y que comprueban quién es cada uno con auth.uid().

-- ============ Tablas ============
create table if not exists public.qm_profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  name       text not null check (char_length(name) between 1 and 30),
  created_at timestamptz not null default now()
);

create table if not exists public.qm_friendships (
  requester  uuid not null references public.qm_profiles(id) on delete cascade,
  addressee  uuid not null references public.qm_profiles(id) on delete cascade,
  status     text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
create index if not exists qm_friendships_addressee on public.qm_friendships (addressee);

-- Una fila por usuario, día y prueba del reto. Se crea al empezar (para que no se pueda repetir)
-- y se completa al terminar.
create table if not exists public.qm_daily_results (
  user_id    uuid not null references public.qm_profiles(id) on delete cascade,
  day        date not null,
  game       text not null check (game in ('letras-es', 'letras-va', 'letras-gl', 'cifras')),
  points     int not null default 0,
  finished   boolean not null default false,
  detail     jsonb,
  started_at timestamptz not null default now(),
  primary key (user_id, day, game)
);
create index if not exists qm_daily_results_day on public.qm_daily_results (day);

alter table public.qm_profiles      enable row level security;
alter table public.qm_friendships   enable row level security;
alter table public.qm_daily_results enable row level security;
revoke all on public.qm_profiles, public.qm_friendships, public.qm_daily_results from anon, authenticated;

-- ============ Utilidades ============
create or replace function public.qm_today()
returns date language sql stable as $$
  select (now() at time zone 'Europe/Madrid')::date
$$;

create or replace function public._qm_me()
returns uuid language plpgsql stable security definer set search_path = public as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'sin_sesion'; end if;
  return v;
end $$;

create or replace function public._qm_friends(p_user uuid)
returns setof uuid language sql stable security definer set search_path = public as $$
  select case when requester = p_user then addressee else requester end
  from public.qm_friendships
  where status = 'accepted' and (requester = p_user or addressee = p_user)
$$;

-- ============ Perfil ============
create or replace function public.qm_set_profile(p_username text, p_name text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := public._qm_me();
  v_user text := lower(trim(p_username));
  v_name text := left(trim(coalesce(nullif(trim(p_name), ''), p_username)), 30);
begin
  if v_user !~ '^[a-z0-9_]{3,20}$' then raise exception 'usuario_invalido'; end if;
  if exists (select 1 from public.qm_profiles where username = v_user and id <> v_me) then
    raise exception 'usuario_ocupado';
  end if;
  insert into public.qm_profiles (id, username, name) values (v_me, v_user, v_name)
  on conflict (id) do update set username = excluded.username, name = excluded.name;
end $$;

-- Todo lo que necesita la pantalla del reto de una vez.
create or replace function public.qm_state()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_me uuid := public._qm_me();
begin
  return jsonb_build_object(
    'today', public.qm_today(),
    'profile', (select to_jsonb(p) - 'created_at' from public.qm_profiles p where p.id = v_me),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'name', p.name) order by p.name)
                         from public.qm_profiles p where p.id in (select public._qm_friends(v_me))), '[]'::jsonb),
    'incoming', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'name', p.name) order by f.created_at)
                          from public.qm_friendships f join public.qm_profiles p on p.id = f.requester
                          where f.addressee = v_me and f.status = 'pending'), '[]'::jsonb),
    'outgoing', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'name', p.name) order by f.created_at)
                          from public.qm_friendships f join public.qm_profiles p on p.id = f.addressee
                          where f.requester = v_me and f.status = 'pending'), '[]'::jsonb),
    'played', coalesce((select jsonb_object_agg(r.game, jsonb_build_object('points', r.points, 'finished', r.finished, 'detail', r.detail))
                        from public.qm_daily_results r where r.user_id = v_me and r.day = public.qm_today()), '{}'::jsonb)
  );
end $$;

-- ============ Amigos ============
create or replace function public.qm_send_request(p_username text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := public._qm_me();
  v_other uuid;
begin
  if not exists (select 1 from public.qm_profiles where id = v_me) then raise exception 'sin_perfil'; end if;
  select id into v_other from public.qm_profiles where username = lower(trim(ltrim(p_username, '@')));
  if v_other is null then raise exception 'usuario_no_existe'; end if;
  if v_other = v_me then raise exception 'eres_tu'; end if;
  -- Si la otra persona ya me lo había pedido, queda aceptado.
  if exists (select 1 from public.qm_friendships where requester = v_other and addressee = v_me) then
    update public.qm_friendships set status = 'accepted' where requester = v_other and addressee = v_me;
    return 'aceptada';
  end if;
  if exists (select 1 from public.qm_friendships where requester = v_me and addressee = v_other) then
    return 'ya_enviada';
  end if;
  insert into public.qm_friendships (requester, addressee) values (v_me, v_other);
  return 'enviada';
end $$;

create or replace function public.qm_respond(p_from uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me();
begin
  if p_accept then
    update public.qm_friendships set status = 'accepted'
    where requester = p_from and addressee = v_me and status = 'pending';
  else
    delete from public.qm_friendships where requester = p_from and addressee = v_me and status = 'pending';
  end if;
end $$;

-- Quita una amistad o cancela una solicitud, en cualquier sentido.
create or replace function public.qm_remove_friend(p_other uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me();
begin
  delete from public.qm_friendships
  where (requester = v_me and addressee = p_other) or (requester = p_other and addressee = v_me);
end $$;

-- ============ Reto diario ============
-- Al empezar una prueba se apunta; si ya estaba apuntada, no se puede repetir.
create or replace function public.qm_start(p_game text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me();
begin
  if not exists (select 1 from public.qm_profiles where id = v_me) then raise exception 'sin_perfil'; end if;
  insert into public.qm_daily_results (user_id, day, game) values (v_me, public.qm_today(), p_game)
  on conflict do nothing;
  return found;
end $$;

-- Al terminar se guardan los puntos. Solo una vez y como mucho 5 minutos después de empezar.
create or replace function public.qm_finish(p_game text, p_points int, p_detail jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me();
begin
  if p_game like 'letras-%' and (p_points < 0 or p_points > 10) then raise exception 'puntos_invalidos'; end if;
  if p_game = 'cifras' and p_points not in (0, 7, 10) then raise exception 'puntos_invalidos'; end if;
  update public.qm_daily_results
  set points = p_points, detail = p_detail, finished = true
  where user_id = v_me and game = p_game and not finished
    and day >= public.qm_today() - 1 and started_at > now() - interval '5 minutes';
end $$;

-- Clasificación entre yo y mis amigos para un idioma: letras de ese idioma + cifras.
-- Las palabras y números de los demás solo se ven si yo ya he terminado esa prueba ese día.
create or replace function public.qm_ranking(p_lang text, p_from date, p_to date)
returns table (user_id uuid, username text, name text, points bigint, letras jsonb, cifras jsonb)
language plpgsql stable security definer set search_path = public as $$
declare
  v_me uuid := public._qm_me();
  v_game text := 'letras-' || p_lang;
  v_ver_letras boolean;
  v_ver_cifras boolean;
begin
  if p_lang not in ('es', 'va', 'gl') then raise exception 'idioma_invalido'; end if;
  if p_to < p_from or p_to - p_from > 31 then raise exception 'rango_invalido'; end if;
  v_ver_letras := p_from = p_to and exists (select 1 from public.qm_daily_results r
    where r.user_id = v_me and r.day = p_from and r.game = v_game and r.finished);
  v_ver_cifras := p_from = p_to and exists (select 1 from public.qm_daily_results r
    where r.user_id = v_me and r.day = p_from and r.game = 'cifras' and r.finished);
  return query
  select p.id, p.username, p.name,
    coalesce(sum(r.points) filter (where r.finished), 0)::bigint,
    case when p_from = p_to then (select jsonb_build_object('points', x.points, 'finished', x.finished,
        'detail', case when v_ver_letras or p.id = v_me then x.detail end)
      from public.qm_daily_results x where x.user_id = p.id and x.day = p_from and x.game = v_game) end,
    case when p_from = p_to then (select jsonb_build_object('points', x.points, 'finished', x.finished,
        'detail', case when v_ver_cifras or p.id = v_me then x.detail end)
      from public.qm_daily_results x where x.user_id = p.id and x.day = p_from and x.game = 'cifras') end
  from public.qm_profiles p
  left join public.qm_daily_results r
    on r.user_id = p.id and r.day between p_from and p_to and r.game in (v_game, 'cifras')
  where p.id = v_me or p.id in (select public._qm_friends(v_me))
  group by p.id, p.username, p.name
  order by 4 desc, p.name;
end $$;

-- ============ Permisos ============
-- Supabase da permiso automático a anon y authenticated sobre las funciones nuevas: se quita a todas
-- y se devuelve solo a las públicas. Las internas (_qm_*) solo las usan las demás funciones.
revoke execute on function public._qm_me(), public._qm_friends(uuid) from public, anon, authenticated;
revoke execute on function
  public._qm_me(), public._qm_friends(uuid),
  public.qm_set_profile(text, text), public.qm_state(), public.qm_send_request(text),
  public.qm_respond(uuid, boolean), public.qm_remove_friend(uuid), public.qm_start(text),
  public.qm_finish(text, int, jsonb), public.qm_ranking(text, date, date)
from public, anon;
grant execute on function
  public.qm_set_profile(text, text), public.qm_state(), public.qm_send_request(text),
  public.qm_respond(uuid, boolean), public.qm_remove_friend(uuid), public.qm_start(text),
  public.qm_finish(text, int, jsonb), public.qm_ranking(text, date, date), public.qm_today()
to authenticated;
