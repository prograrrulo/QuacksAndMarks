-- QuacksAndMarks, parte 2: historial de jugadas (estadísticas) y partidas en directo entre amigos.
-- Se ejecuta en el SQL Editor DESPUÉS de quacksandmarks.sql. Se puede volver a ejecutar sin perder datos.
-- Igual que en la parte 1: RLS activado, sin políticas, y todo a través de funciones que comprueban auth.uid().

-- ============ Historial de jugadas ============
-- Una fila por cada tirada de letras o cifras que termina alguien, en cualquier modo.
-- detail usa siempre las mismas claves:
--   letras: { palabra, largo (letras de la palabra válida, 0 si no vale), maximo, letras }
--   cifras: { valor, objetivo, distancia }
create table if not exists public.qm_plays (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references public.qm_profiles(id) on delete cascade,
  played_at timestamptz not null default now(),
  mode      text not null check (mode in ('libre', 'reto', 'duelo')),
  game      text not null check (game in ('letras', 'cifras')),
  lang      text check (lang in ('es', 'va', 'gl')),
  points    int not null default 0,
  detail    jsonb
);
create index if not exists qm_plays_user on public.qm_plays (user_id, played_at desc);

-- ============ Partidas en directo ============
-- 10 rondas: letras en las pares (0, 2, 4, 6, 8) y cifras en las impares.
-- En las de letras elige las vocales un jugador, por turnos (empieza quien reta).
-- Fases de cada ronda: choose (elegir vocales, solo letras) -> play -> reveal.
create table if not exists public.qm_matches (
  id            uuid primary key default gen_random_uuid(),
  player1       uuid not null references public.qm_profiles(id) on delete cascade, -- quien reta
  player2       uuid not null references public.qm_profiles(id) on delete cascade,
  lang          text not null check (lang in ('es', 'va', 'gl')),
  status        text not null default 'invited'
                check (status in ('invited', 'playing', 'finished', 'cancelled', 'abandoned')),
  round         int not null default 0,
  phase         text check (phase in ('choose', 'play', 'reveal')),
  chooser       uuid,
  vowels        int,
  seed          int,
  phase_started timestamptz,
  deadline      timestamptz,
  score1        int not null default 0,
  score2        int not null default 0,
  ready1        boolean not null default false,
  ready2        boolean not null default false,
  abandoned_by  uuid,
  created_at    timestamptz not null default now(),
  check (player1 <> player2)
);
create index if not exists qm_matches_p1 on public.qm_matches (player1, status);
create index if not exists qm_matches_p2 on public.qm_matches (player2, status);

-- value: en letras, letras de la palabra válida (0 si no vale); en cifras, distancia al objetivo.
create table if not exists public.qm_match_answers (
  match_id    uuid not null references public.qm_matches(id) on delete cascade,
  round       int not null,
  user_id     uuid not null references public.qm_profiles(id) on delete cascade,
  value       int,
  detail      jsonb,
  points      int not null default 0,
  answered_at timestamptz not null default now(),
  primary key (match_id, round, user_id)
);

alter table public.qm_plays         enable row level security;
alter table public.qm_matches       enable row level security;
alter table public.qm_match_answers enable row level security;
revoke all on public.qm_plays, public.qm_matches, public.qm_match_answers from anon, authenticated;

-- ============ Guardar jugadas ============
create or replace function public._qm_check_detail(p_game text, p_detail jsonb)
returns void language plpgsql immutable as $$
begin
  if p_game = 'letras' and coalesce((p_detail->>'largo')::int, 0) not between 0 and 10 then raise exception 'datos_invalidos'; end if;
  if p_game = 'cifras' and coalesce((p_detail->>'distancia')::int, 0) not between 0 and 1000 then raise exception 'datos_invalidos'; end if;
end $$;

-- Partidas libres (pestañas de letras y cifras).
create or replace function public.qm_record(p_game text, p_lang text, p_points int, p_detail jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me();
begin
  if not exists (select 1 from public.qm_profiles where id = v_me) then raise exception 'sin_perfil'; end if;
  if p_game not in ('letras', 'cifras') or p_points not between 0 and 10 then raise exception 'datos_invalidos'; end if;
  perform public._qm_check_detail(p_game, p_detail);
  insert into public.qm_plays (user_id, mode, game, lang, points, detail)
  values (v_me, 'libre', p_game, case when p_game = 'letras' then p_lang end, p_points, p_detail);
end $$;

-- Reto diario: igual que en la parte 1, y además se apunta en el historial.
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
  if found then
    insert into public.qm_plays (user_id, mode, game, lang, points, detail)
    values (v_me, 'reto', case when p_game = 'cifras' then 'cifras' else 'letras' end,
            case when p_game like 'letras-%' then substr(p_game, 8) end, p_points, p_detail);
  end if;
end $$;

-- ============ Partidas: motor ============
-- Tiempos (segundos): elegir vocales 20; letras 30 (+3 de destapar fichas); cifras 40;
-- 5 de margen para que lleguen las respuestas; 15 para ver el resultado de la ronda.
create or replace function public._qm_match_start_play(p_id uuid, p_vowels int)
returns void language plpgsql security definer set search_path = public as $$
declare v_round int;
begin
  select round into v_round from public.qm_matches where id = p_id;
  update public.qm_matches set
    phase = 'play', vowels = p_vowels, seed = floor(random() * 2147483647)::int,
    phase_started = now(),
    deadline = now() + case when v_round % 2 = 0 then interval '33 seconds' else interval '40 seconds' end,
    ready1 = false, ready2 = false
  where id = p_id;
end $$;

create or replace function public._qm_match_resolve(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  m public.qm_matches;
  v1 int; v2 int; p1 int := 0; p2 int := 0; best int;
  es_letras boolean;
begin
  select * into m from public.qm_matches where id = p_id;
  es_letras := m.round % 2 = 0;
  insert into public.qm_match_answers (match_id, round, user_id) values (m.id, m.round, m.player1), (m.id, m.round, m.player2)
  on conflict do nothing;
  select value into v1 from public.qm_match_answers where match_id = m.id and round = m.round and user_id = m.player1;
  select value into v2 from public.qm_match_answers where match_id = m.id and round = m.round and user_id = m.player2;
  if es_letras then
    -- La palabra más larga se lleva tantos puntos como letras; si empatan, los dos.
    best := greatest(coalesce(v1, 0), coalesce(v2, 0));
    if best > 0 then
      if coalesce(v1, 0) = best then p1 := best; end if;
      if coalesce(v2, 0) = best then p2 := best; end if;
    end if;
  else
    -- Cifras: el exacto 10; si nadie lo es, el más cercano 7; si empatan, los dos.
    best := least(coalesce(v1, 100000), coalesce(v2, 100000));
    if best < 100000 then
      if v1 = best then p1 := case when best = 0 then 10 else 7 end; end if;
      if v2 = best then p2 := case when best = 0 then 10 else 7 end; end if;
    end if;
  end if;
  update public.qm_match_answers set points = case when user_id = m.player1 then p1 else p2 end
  where match_id = m.id and round = m.round;
  update public.qm_matches set score1 = score1 + p1, score2 = score2 + p2,
    phase = 'reveal', deadline = now() + interval '15 seconds', ready1 = false, ready2 = false
  where id = m.id;
  insert into public.qm_plays (user_id, mode, game, lang, points, detail)
  select a.user_id, 'duelo', case when es_letras then 'letras' else 'cifras' end,
         case when es_letras then m.lang end, a.points,
         coalesce(a.detail, '{}'::jsonb) || jsonb_build_object('partida', m.id)
  from public.qm_match_answers a
  where a.match_id = m.id and a.round = m.round and a.value is not null;
end $$;

create or replace function public._qm_match_next(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare m public.qm_matches; r int;
begin
  select * into m from public.qm_matches where id = p_id;
  if m.round >= 9 then
    update public.qm_matches set status = 'finished', phase = null, deadline = null where id = p_id;
    return;
  end if;
  r := m.round + 1;
  if r % 2 = 0 then
    update public.qm_matches set round = r, phase = 'choose', vowels = null, seed = null,
      chooser = case when (r / 2) % 2 = 0 then player1 else player2 end,
      phase_started = now(), deadline = now() + interval '20 seconds', ready1 = false, ready2 = false
    where id = p_id;
  else
    update public.qm_matches set round = r, chooser = null where id = p_id;
    perform public._qm_match_start_play(p_id, null);
  end if;
end $$;

-- Avanza la partida si se ha pasado algún plazo. La llaman los jugadores cada segundo.
create or replace function public._qm_match_tick(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare m public.qm_matches;
begin
  select * into m from public.qm_matches where id = p_id for update;
  if m.status = 'invited' and m.created_at < now() - interval '3 minutes' then
    update public.qm_matches set status = 'cancelled' where id = p_id;
  elsif m.status = 'playing' then
    if m.phase = 'choose' and now() > m.deadline then
      perform public._qm_match_start_play(p_id, 4 + floor(random() * 2)::int);
    elsif m.phase = 'play' and now() > m.deadline + interval '5 seconds' then
      perform public._qm_match_resolve(p_id);
    elsif m.phase = 'reveal' and (now() > m.deadline or (m.ready1 and m.ready2)) then
      perform public._qm_match_next(p_id);
    end if;
  end if;
end $$;

create or replace function public._qm_match_mine(p_id uuid, p_me uuid)
returns public.qm_matches language plpgsql security definer set search_path = public as $$
declare m public.qm_matches;
begin
  select * into m from public.qm_matches where id = p_id for update;
  if m.id is null or p_me not in (m.player1, m.player2) then raise exception 'partida_no_existe'; end if;
  return m;
end $$;

-- ============ Partidas: lo que llaman los jugadores ============
create or replace function public.qm_match_invite(p_friend uuid, p_lang text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me(); v_id uuid;
begin
  if p_lang not in ('es', 'va', 'gl') then raise exception 'idioma_invalido'; end if;
  if p_friend not in (select public._qm_friends(v_me)) then raise exception 'no_es_amigo'; end if;
  if exists (select 1 from public.qm_matches where status = 'playing' and v_me in (player1, player2)) then
    raise exception 'ya_en_partida';
  end if;
  update public.qm_matches set status = 'cancelled' where player1 = v_me and status = 'invited';
  insert into public.qm_matches (player1, player2, lang) values (v_me, p_friend, p_lang) returning id into v_id;
  return v_id;
end $$;

create or replace function public.qm_match_respond(p_match uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me(); m public.qm_matches;
begin
  m := public._qm_match_mine(p_match, v_me);
  if m.player2 <> v_me or m.status <> 'invited' or m.created_at < now() - interval '3 minutes' then
    raise exception 'invitacion_caducada';
  end if;
  if not p_accept then
    update public.qm_matches set status = 'cancelled' where id = p_match;
    return;
  end if;
  if exists (select 1 from public.qm_matches where status = 'playing' and v_me in (player1, player2)) then
    raise exception 'ya_en_partida';
  end if;
  update public.qm_matches set status = 'playing', round = 0, phase = 'choose', chooser = player1,
    phase_started = now(), deadline = now() + interval '20 seconds'
  where id = p_match;
end $$;

-- Cancela una invitación o abandona una partida empezada (la gana el otro).
create or replace function public.qm_match_cancel(p_match uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me(); m public.qm_matches;
begin
  m := public._qm_match_mine(p_match, v_me);
  if m.status = 'invited' then
    update public.qm_matches set status = 'cancelled' where id = p_match;
  elsif m.status = 'playing' then
    update public.qm_matches set status = 'abandoned', abandoned_by = v_me, phase = null, deadline = null where id = p_match;
  end if;
end $$;

create or replace function public.qm_match_choose(p_match uuid, p_vowels int)
returns void language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me(); m public.qm_matches;
begin
  m := public._qm_match_mine(p_match, v_me);
  if m.status <> 'playing' or m.phase <> 'choose' or m.chooser <> v_me then raise exception 'no_te_toca'; end if;
  if p_vowels not between 3 and 6 then raise exception 'datos_invalidos'; end if;
  perform public._qm_match_start_play(p_match, p_vowels);
end $$;

create or replace function public.qm_match_submit(p_match uuid, p_round int, p_value int, p_detail jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me(); m public.qm_matches; n int;
begin
  m := public._qm_match_mine(p_match, v_me);
  if m.status <> 'playing' or m.phase <> 'play' or m.round <> p_round or now() > m.deadline + interval '5 seconds' then
    return; -- llega tarde: no cuenta
  end if;
  if (m.round % 2 = 0 and p_value not between 0 and 10) or (m.round % 2 = 1 and p_value not between 0 and 1000) then
    raise exception 'datos_invalidos';
  end if;
  insert into public.qm_match_answers (match_id, round, user_id, value, detail)
  values (p_match, p_round, v_me, p_value, p_detail) on conflict do nothing;
  select count(*) into n from public.qm_match_answers where match_id = p_match and round = p_round and value is not null;
  if n = 2 then perform public._qm_match_resolve(p_match); end if;
end $$;

create or replace function public.qm_match_ready(p_match uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me(); m public.qm_matches;
begin
  m := public._qm_match_mine(p_match, v_me);
  if m.status <> 'playing' or m.phase <> 'reveal' then return; end if;
  if v_me = m.player1 then update public.qm_matches set ready1 = true where id = p_match;
  else update public.qm_matches set ready2 = true where id = p_match; end if;
  perform public._qm_match_tick(p_match);
end $$;

-- Estado de la partida (y la hace avanzar si toca). Las respuestas del rival en la ronda
-- actual solo se ven cuando la ronda ya está resuelta.
create or replace function public.qm_match_poll(p_match uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me(); m public.qm_matches;
begin
  perform public._qm_match_mine(p_match, v_me);
  perform public._qm_match_tick(p_match);
  select * into m from public.qm_matches where id = p_match;
  return jsonb_build_object(
    'id', m.id, 'status', m.status, 'round', m.round, 'phase', m.phase, 'chooser', m.chooser,
    'vowels', m.vowels, 'seed', m.seed, 'lang', m.lang, 'deadline', m.deadline, 'now', now(),
    'score1', m.score1, 'score2', m.score2, 'abandoned_by', m.abandoned_by,
    'ready', case when v_me = m.player1 then m.ready1 else m.ready2 end,
    'me', case when v_me = m.player1 then 1 else 2 end,
    'player1', (select jsonb_build_object('id', id, 'username', username, 'name', name) from public.qm_profiles where id = m.player1),
    'player2', (select jsonb_build_object('id', id, 'username', username, 'name', name) from public.qm_profiles where id = m.player2),
    'answers', coalesce((select jsonb_agg(jsonb_build_object('round', a.round, 'user_id', a.user_id,
        'answered', a.value is not null, 'points', a.points,
        'value', case when a.user_id = v_me or a.round < m.round or m.phase = 'reveal' or m.status <> 'playing' then a.value end,
        'detail', case when a.user_id = v_me or a.round < m.round or m.phase = 'reveal' or m.status <> 'playing' then a.detail end)
        order by a.round)
      from public.qm_match_answers a where a.match_id = m.id), '[]'::jsonb)
  );
end $$;

-- Invitaciones pendientes y partida en curso.
create or replace function public.qm_lobby()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._qm_me();
begin
  update public.qm_matches set status = 'cancelled'
  where status = 'invited' and created_at < now() - interval '3 minutes' and v_me in (player1, player2);
  return jsonb_build_object(
    'active', (select id from public.qm_matches where status = 'playing' and v_me in (player1, player2)
               order by created_at desc limit 1),
    'incoming', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'lang', m.lang,
        'from', jsonb_build_object('id', p.id, 'username', p.username, 'name', p.name)) order by m.created_at)
      from public.qm_matches m join public.qm_profiles p on p.id = m.player1
      where m.player2 = v_me and m.status = 'invited'), '[]'::jsonb),
    'outgoing', (select jsonb_build_object('id', m.id, 'lang', m.lang,
        'to', jsonb_build_object('id', p.id, 'username', p.username, 'name', p.name))
      from public.qm_matches m join public.qm_profiles p on p.id = m.player2
      where m.player1 = v_me and m.status = 'invited' order by m.created_at desc limit 1)
  );
end $$;

-- ============ Estadísticas ============
create or replace function public.qm_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_me uuid := public._qm_me();
begin
  return jsonb_build_object(
    'letras', (select jsonb_build_object(
        'jugadas', count(*),
        'validas', count(*) filter (where (detail->>'largo')::int > 0),
        'media', round(avg(coalesce((detail->>'largo')::int, 0)), 1),
        'maximas', count(*) filter (where (detail->>'largo')::int > 0 and (detail->>'largo')::int >= (detail->>'maximo')::int),
        'por_largo', coalesce((select jsonb_object_agg(l, c) from (
            select coalesce((detail->>'largo')::int, 0) l, count(*) c from public.qm_plays
            where user_id = v_me and game = 'letras' group by 1) x), '{}'::jsonb))
      from public.qm_plays where user_id = v_me and game = 'letras'),
    'mejores', coalesce((select jsonb_agg(jsonb_build_object('palabra', palabra, 'largo', largo, 'lang', lang) order by largo desc, cuando desc)
      from (select detail->>'palabra' palabra, (detail->>'largo')::int largo, lang, max(played_at) cuando
            from public.qm_plays where user_id = v_me and game = 'letras' and (detail->>'largo')::int > 0
              and detail->>'palabra' is not null
            group by 1, 2, 3 order by 2 desc, 4 desc limit 10) x), '[]'::jsonb),
    'cifras', (select jsonb_build_object(
        'jugadas', count(*),
        'exactas', count(*) filter (where (detail->>'distancia')::int = 0),
        'media_distancia', round(avg((detail->>'distancia')::int), 1))
      from public.qm_plays where user_id = v_me and game = 'cifras'),
    'modos', coalesce((select jsonb_object_agg(mode, c) from (
        select mode, count(*) c from public.qm_plays where user_id = v_me group by 1) x), '{}'::jsonb),
    'partidas', (select jsonb_build_object(
        'jugadas', count(*),
        'ganadas', count(*) filter (where (status = 'finished' and (case when player1 = v_me then score1 > score2 else score2 > score1 end))
                                     or (status = 'abandoned' and abandoned_by <> v_me)),
        'perdidas', count(*) filter (where (status = 'finished' and (case when player1 = v_me then score1 < score2 else score2 < score1 end))
                                      or (status = 'abandoned' and abandoned_by = v_me)),
        'empatadas', count(*) filter (where status = 'finished' and score1 = score2))
      from public.qm_matches where status in ('finished', 'abandoned') and v_me in (player1, player2)),
    'ultimas_partidas', coalesce((select jsonb_agg(x order by x.cuando desc) from (
        select m.created_at cuando, m.status, m.abandoned_by = v_me as abandone,
          case when m.player1 = v_me then m.score1 else m.score2 end yo,
          case when m.player1 = v_me then m.score2 else m.score1 end rival,
          (select p.name from public.qm_profiles p where p.id = case when m.player1 = v_me then m.player2 else m.player1 end) rival_nombre
        from public.qm_matches m where m.status in ('finished', 'abandoned') and v_me in (m.player1, m.player2)
        order by m.created_at desc limit 5) x), '[]'::jsonb),
    'reto', (select jsonb_build_object('dias', count(distinct day), 'mejor', coalesce(max(total), 0))
      from (select day, sum(points) total from public.qm_daily_results
            where user_id = v_me and finished group by day) d)
  );
end $$;

-- ============ Permisos ============
revoke execute on function
  public._qm_check_detail(text, jsonb), public._qm_match_start_play(uuid, int), public._qm_match_resolve(uuid),
  public._qm_match_next(uuid), public._qm_match_tick(uuid), public._qm_match_mine(uuid, uuid)
from public, anon, authenticated;
revoke execute on function
  public.qm_record(text, text, int, jsonb), public.qm_finish(text, int, jsonb),
  public.qm_match_invite(uuid, text), public.qm_match_respond(uuid, boolean), public.qm_match_cancel(uuid),
  public.qm_match_choose(uuid, int), public.qm_match_submit(uuid, int, int, jsonb), public.qm_match_ready(uuid),
  public.qm_match_poll(uuid), public.qm_lobby(), public.qm_stats()
from public, anon;
grant execute on function
  public.qm_record(text, text, int, jsonb), public.qm_finish(text, int, jsonb),
  public.qm_match_invite(uuid, text), public.qm_match_respond(uuid, boolean), public.qm_match_cancel(uuid),
  public.qm_match_choose(uuid, int), public.qm_match_submit(uuid, int, int, jsonb), public.qm_match_ready(uuid),
  public.qm_match_poll(uuid), public.qm_lobby(), public.qm_stats()
to authenticated;
