-- 雲端題庫：老師改題庫，全班一起更新。
-- 用法：Supabase 後台 → SQL Editor → 貼上整份 → 改下面的密碼 → 按 Run。
-- 可以重複執行；重複執行會換成新密碼，題庫不會不見。
-- 這裡只放題目，不放學生的名字、分數和錯題。題目是公開的（學生不用登入就能讀），要改一定要密碼。

create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.class_bank(
  id int primary key default 1 check(id=1),
  ver bigint not null,
  pack jsonb not null);
create table if not exists private.bank_key(
  id int primary key default 1 check(id=1),
  hash text not null,                      -- 只存加密後的密碼
  fails int not null default 0,
  since timestamptz not null default now());

alter table public.class_bank enable row level security;
alter table private.bank_key enable row level security;
revoke all on public.class_bank from public, anon, authenticated;
revoke all on private.bank_key from public, anon, authenticated;
grant select on public.class_bank to anon, authenticated;
drop policy if exists class_bank_read on public.class_bank;
create policy class_bank_read on public.class_bank for select to anon, authenticated using (true);

-- pw 密碼、pack 題庫（空的＝只檢查密碼）、base 這台平板上次看到的版本（不一樣＝別台改過，不直接蓋掉）
create or replace function public.bank_save(pw text, pack jsonb default null, base bigint default 0) returns jsonb
language plpgsql security definer set search_path='' as $$
declare k private.bank_key; cur bigint; v bigint;
begin
  select * into k from private.bank_key where id=1 for update;
  if not found then return '{"err":"setup"}'; end if;
  if k.since < now() - interval '10 minutes' then k.fails := 0; k.since := now(); end if;
  if k.fails >= 20 then return '{"err":"wait"}'; end if;   -- 10 分鐘內錯 20 次就先停，防止亂猜
  if pw is null or length(pw) > 72 or extensions.crypt(pw, k.hash) <> k.hash then
    update private.bank_key set fails=k.fails+1, since=k.since where id=1;
    return '{"err":"pw"}';
  end if;
  update private.bank_key set fails=0, since=now() where id=1;
  select c.ver into cur from public.class_bank c where c.id=1;
  cur := coalesce(cur,0);
  if pack is null then return jsonb_build_object('ok',true,'ver',cur); end if;
  if cur <> coalesce(base,0) then return jsonb_build_object('err','newer','ver',cur); end if;
  if jsonb_typeof(pack->'items') is distinct from 'array' or jsonb_array_length(pack->'items')=0 then return '{"err":"empty"}'; end if;
  if octet_length(pack::text) > 3000000 then return '{"err":"big"}'; end if;
  v := greatest(cur+1, (extract(epoch from clock_timestamp())*1000)::bigint);
  insert into public.class_bank(id,ver,pack) values(1,v,bank_save.pack)
    on conflict(id) do update set ver=excluded.ver, pack=excluded.pack;
  return jsonb_build_object('ok',true,'ver',v);
end $$;
revoke all on function public.bank_save(text,jsonb,bigint) from public;
grant execute on function public.bank_save(text,jsonb,bigint) to anon, authenticated;

-- ↓↓↓ 把「改成你的密碼」換成你自己的密碼（8 個字以上），引號要留著 ↓↓↓
do $$
declare pw text := '改成你的密碼';
begin
  if pw = '改成'||'你的密碼' or length(pw) < 8 then raise exception '請先把密碼換成你自己的，至少 8 個字，再按一次 Run'; end if;
  insert into private.bank_key(id,hash) values(1,extensions.crypt(pw,extensions.gen_salt('bf',10)))
    on conflict(id) do update set hash=excluded.hash, fails=0, since=now();
end $$;
notify pgrst, 'reload schema';
