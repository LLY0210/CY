-- 104光年 小游戏排行榜（Supabase）
-- 在 Supabase 项目的 SQL Editor 里，把这整个文件粘进去运行一次即可；重复运行也没关系。
--
-- 规则：
--   * 一个名字只能被一个玩家登记（不分大小写、忽略空格）。登记时浏览器生成一个找回码，
--     只存它的哈希；之后上传分数、换设备找回名字都要用这个找回码。
--   * 每个玩家每个游戏只记最高分。网站只能通过下面三个函数写入，表本身对外只读分数。
--   * 「小七仔」（默认昵称）和冒充本人或官方的名字不能登记。
--   * 删除不合适的名字：在 Table Editor 里打开 players 表删掉那一行，他的分数会一起删掉。

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.players (
  name text primary key,
  name_key text not null unique,
  code_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.scores (
  game text not null check (game in ('dabao', 'mole')),
  name text not null references public.players (name) on update cascade on delete cascade,
  score integer not null check (score >= 0),
  updated_at timestamptz not null default now(),
  primary key (game, name)
);
create index if not exists scores_rank on public.scores (game, score desc, updated_at);

alter table public.players enable row level security;
alter table public.scores enable row level security;
revoke all on public.players from anon, authenticated;
revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;
drop policy if exists "scores are public" on public.scores;
create policy "scores are public" on public.scores for select to anon, authenticated using (true);

-- The same name with different case or spaces is the same name.
create or replace function public.board_key(p_name text) returns text
language sql immutable set search_path = public as $$
  select lower(regexp_replace(coalesce(p_name, ''), '\s', '', 'g'))
$$;

create or replace function public.board_name_check(p_name text) returns text
language plpgsql immutable set search_path = public as $$
declare
  k text := public.board_key(p_name);
begin
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 12 then return 'length'; end if;
  if k = '小七仔' then return 'default'; end if;
  if k in ('瑶瑶', '七仔') or k ~ '(陈瑶|sebrina|chenyao|管理员|官方|admin)' then return 'reserved'; end if;
  return 'ok';
end
$$;

-- Is this name already registered? (The door asks before a visitor walks in.)
create or replace function public.name_taken(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.players where name_key = public.board_key(p_name))
$$;

-- Register a name, or take back one's own name on a new device with its recovery code.
-- Returns {status: ok | taken | default | reserved | length | code, name}.
create or replace function public.claim_name(p_name text, p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_check text := public.board_name_check(p_name);
  v_player public.players;
begin
  if char_length(coalesce(p_code, '')) < 8 then return jsonb_build_object('status', 'code'); end if;
  select * into v_player from public.players where name_key = public.board_key(v_name);
  if found then
    if v_player.code_hash = crypt(p_code, v_player.code_hash) then
      return jsonb_build_object('status', 'ok', 'name', v_player.name);
    end if;
    return jsonb_build_object('status', 'taken');
  end if;
  if v_check <> 'ok' then return jsonb_build_object('status', v_check); end if;
  insert into public.players (name, name_key, code_hash)
    values (v_name, public.board_key(v_name), crypt(p_code, gen_salt('bf')))
    on conflict do nothing;
  if not found then return jsonb_build_object('status', 'taken'); end if;
  return jsonb_build_object('status', 'ok', 'name', v_name);
end
$$;

-- Keep a player's best score for one game. Returns {status: ok | denied | invalid, best, rank}.
create or replace function public.submit_score(p_name text, p_code text, p_game text, p_score integer)
returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_player public.players;
  v_best integer;
begin
  select * into v_player from public.players where name_key = public.board_key(p_name);
  if not found or v_player.code_hash <> crypt(coalesce(p_code, ''), v_player.code_hash) then
    return jsonb_build_object('status', 'denied');
  end if;
  -- 捏捏大宝 lasts 30 seconds; 合成幸福大王 ends when the faces pile over the line.
  if p_game not in ('dabao', 'mole') or p_score is null or p_score < 0
     or p_score > case p_game when 'mole' then 900 else 100000 end then
    return jsonb_build_object('status', 'invalid');
  end if;
  insert into public.scores as s (game, name, score) values (p_game, v_player.name, p_score)
    on conflict (game, name) do update
      set score = greatest(s.score, excluded.score),
          updated_at = case when excluded.score > s.score then now() else s.updated_at end
    returning s.score into v_best;
  return jsonb_build_object('status', 'ok', 'best', v_best,
    'rank', (select count(*) + 1 from public.scores where game = p_game and score > v_best));
end
$$;

revoke all on function public.name_taken(text) from public;
revoke all on function public.claim_name(text, text) from public;
revoke all on function public.submit_score(text, text, text, integer) from public;
grant execute on function public.name_taken(text) to anon, authenticated;
grant execute on function public.claim_name(text, text) to anon, authenticated;
grant execute on function public.submit_score(text, text, text, integer) to anon, authenticated;
