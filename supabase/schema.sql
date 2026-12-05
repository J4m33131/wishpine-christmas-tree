-- ============================================================================
-- WishPine — Giant Christmas Wish Tree
-- Supabase PostgreSQL Schema (คัดลอกทั้งหมดไปวางใน Supabase SQL Editor แล้วกด Run)
-- ============================================================================

-- 1) ตารางเก็บต้นคริสต์มาสส่วนตัว (และต้นส่วนกลาง 'community')
create table if not exists public.trees (
  id text primary key,
  name text not null check (char_length(name) between 1 and 60),
  owner_name text not null check (char_length(owner_name) between 1 and 40),
  greeting text not null default '' check (char_length(greeting) <= 200),
  theme text not null default 'classic-pine'
    check (theme in ('classic-pine', 'snowy-frost', 'golden-midnight')),
  scene text not null default 'winter-aurora'
    check (scene in ('winter-aurora', 'fireplace', 'snowy-window', 'candlelit-parlor')),
  custom_bg_url text,
  unlock_on_christmas boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2) ตารางเก็บคำอธิษฐานและของขวัญที่ห้อยบนต้น
create table if not exists public.wishes (
  id text primary key,
  tree_id text not null references public.trees(id) on delete cascade,
  ornament_type text not null default 'gift-red'
    check (ornament_type in (
      'gift-red', 'gift-mint', 'bauble-gold', 'bauble-ruby',
      'star-wish', 'stocking', 'gingerbread', 'candy-cane'
    )),
  author text not null default 'ผู้ไม่ประสงค์ออกนาม' check (char_length(author) <= 48),
  message text not null check (char_length(message) between 1 and 300),
  slot_index integer not null default 0 check (slot_index between 0 and 39),
  hearts integer not null default 0 check (hearts >= 0),
  sparkles integer not null default 0 check (sparkles >= 0),
  is_secret_santa boolean not null default false,
  secret_hint text check (secret_hint is null or char_length(secret_hint) <= 80),
  song_title text check (song_title is null or char_length(song_title) <= 80),
  song_url text check (song_url is null or char_length(song_url) <= 300),
  is_vip boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_wishes_tree_created
  on public.wishes (tree_id, created_at desc);

-- 3) ตารางเก็บประวัติโดเนท (พร้อมรองรับการตรวจสลิป SlipOK / EasySlip ในอนาคต)
create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  supporter_name text not null default 'Santa Supporter',
  amount numeric(10, 2) not null check (amount > 0),
  trans_ref text unique,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4) สร้างแถวต้นส่วนกลาง 'community' ไว้ล่วงหน้า
insert into public.trees (id, name, owner_name, greeting, theme, scene, unlock_on_christmas)
values (
  'community',
  'ต้นคริสต์มาสยักษ์คำอธิษฐานส่วนกลาง',
  'WishPine',
  'คลิกที่ของขวัญแต่ละชิ้นบนต้นยักษ์เพื่ออ่านคำอธิษฐาน หรือห้อยกล่องของขวัญของคุณขึ้นต้นนี้',
  'classic-pine',
  'winter-aurora',
  false
)
on conflict (id) do nothing;

-- 5) ใส่คำอธิษฐานตัวอย่างเริ่มต้นบนต้นส่วนกลาง (รันซ้ำได้ปลอดภัย ไม่ซ้ำ)
insert into public.wishes (
  id, tree_id, ornament_type, author, message, slot_index, hearts, sparkles,
  is_secret_santa, secret_hint, song_title, song_url, is_vip, created_at
)
values
  ('seed-1', 'community', 'star-wish', 'น้ำหวาน ✨',
   'ขอให้ปีหน้าเป็นปีที่ใจดีกับทุกคน สุขภาพแข็งแรง นอนหลับเต็มอิ่มทุกคืน และได้เจอเรื่องราวที่ทำให้ยิ้มได้ทุกวันเลยนะ',
   0, 48, 31, false, null, 'All I Want for Christmas Is You',
   'https://open.spotify.com/search/All%20I%20Want%20for%20Christmas%20Is%20You', true, now() - interval '3 days'),
  ('seed-2', 'community', 'gift-red', 'ต้นกล้า',
   'ขอให้สอบติดคณะที่ตั้งใจไว้ และขอให้คุณพ่อคุณแม่แข็งแรงอยู่ด้วยกันไปนานๆ สุขสันต์วันคริสต์มาสครับ 🎄',
   2, 29, 17, false, null, null, null, false, now() - interval '2 days 20 hours'),
  ('seed-3', 'community', 'bauble-gold', 'พลอยใส',
   'ขอให้งานที่กำลังปั้นอยู่สำเร็จลุล่วงด้วยดี มีเงินเก็บไปดูหิมะที่ฮอกไกโดปลายปีหน้า!',
   4, 35, 22, false, null, null, null, true, now() - interval '2 days 14 hours'),
  ('seed-4', 'community', 'gingerbread', 'ซานต้าปริศนา 🎅',
   'ถึงใครก็ตามที่กำลังเหนื่อยและมาเปิดอ่านข้อความนี้ ขอส่งกอดอุ่นๆ ให้นะครับ คุณเก่งมากแล้วที่ผ่านปีนี้มาได้ ❄️',
   7, 61, 38, true, 'คนที่ชอบซื้อชานมไข่มุกมาฝากบ่อยๆ 🧋', null, null, false, now() - interval '2 days 6 hours'),
  ('seed-5', 'community', 'gift-mint', 'มายด์',
   'ขอให้เจอคนน่ารักๆ เพื่อนร่วมงานที่เข้าใจกัน และมีเวลาได้ทำสิ่งที่รักมากขึ้นในปี 2027',
   9, 21, 12, false, null, null, null, false, now() - interval '1 day 22 hours'),
  ('seed-6', 'community', 'stocking', 'เจ้าแมวส้ม 🐱',
   'ขอขนมแมวเลียไม่จำกัด และขอให้ทาสทุกคนถูกหวยรวยเบอร์จะได้ซื้อของเล่นมาให้เยอะๆ เมี๊ยว!',
   12, 74, 33, false, null, null, null, false, now() - interval '1 day 16 hours'),
  ('seed-7', 'community', 'bauble-ruby', 'ฟิล์ม',
   'ขอให้โปรเจกต์ที่ซุ่มทำอยู่ปังๆ คนรักเยอะๆ และได้พักผ่อนแบบไม่ต้องกังวลเรื่องงานบ้างนะ',
   14, 26, 15, false, null, null, null, false, now() - interval '1 day 10 hours'),
  ('seed-8', 'community', 'candy-cane', 'แจนนี่',
   'Merry Christmas! ขอให้ความรักของเราหวานอบอุ่นและอยู่ฉลองใต้ต้นคริสต์มาสด้วยกันไปทุกปีเลย 💌',
   16, 38, 19, false, null, 'Last Christmas — Wham!',
   'https://open.spotify.com/search/Last%20Christmas%20Wham', true, now() - interval '1 day 4 hours'),
  ('seed-9', 'community', 'gift-red', 'นักเดินทางนิรนาม',
   'ปีนี้ผ่านอะไรมาเยอะมาก ขอบคุณตัวเองที่ไม่ยอมแพ้ ปีหน้าขอให้ใจเบาขึ้นและยิ้มง่ายขึ้นอีกนิดนะ',
   19, 45, 29, false, null, null, null, false, now() - interval '18 hours'),
  ('seed-10', 'community', 'star-wish', 'เบสท์',
   'ขอให้ทุกคนที่เข้ามาห้อยของขวัญบนต้นยักษ์นี้ สมหวังในคำอธิษฐานทุกข้อเลยครับ ✨🎄',
   22, 33, 24, false, null, null, null, false, now() - interval '12 hours'),
  ('seed-11', 'community', 'bauble-gold', 'ซานต้าปริศนา 🎅',
   'แอบปลื้มความตั้งใจของเธอมาทั้งเทอมเลยนะ ขอให้ปลายภาคนี้ได้ A ทุกวิชาเลย!',
   25, 54, 27, true, 'คนที่นั่งแถวหลังห้องเรียนวันอังคาร 👀', null, null, false, now() - interval '8 hours'),
  ('seed-12', 'community', 'gift-mint', 'ปันปัน',
   'ขอให้มีเวลาไปเที่ยวทะเลกับแก๊งเพื่อนครบทุกคนในปีหน้า ไม่เทกันนะ!',
   28, 19, 11, false, null, null, null, false, now() - interval '4 hours')
on conflict (id) do nothing;

-- 6) เปิด Row Level Security (RLS) และตั้งสิทธิ์ตาราง + Policy ที่ปลอดภัย
grant usage on schema public to anon, authenticated;
grant select, insert on table public.trees to anon, authenticated;
grant select, insert on table public.wishes to anon, authenticated;
grant insert on table public.donations to anon, authenticated;

alter table public.trees enable row level security;
alter table public.wishes enable row level security;
alter table public.donations enable row level security;

-- Trees: ทุกคนอ่านได้และสร้างต้นส่วนตัวใหม่ได้
drop policy if exists "Public can view trees" on public.trees;
create policy "Public can view trees"
  on public.trees for select
  using (true);

drop policy if exists "Public can create personal trees" on public.trees;
create policy "Public can create personal trees"
  on public.trees for insert
  with check (id <> 'community');

-- Wishes: ทุกคนอ่านได้และห้อยคำอธิษฐานเพิ่มได้ (ไม่อนุญาตให้ลบ/แก้ข้อความคนอื่นตรงๆ)
drop policy if exists "Public can view wishes" on public.wishes;
create policy "Public can view wishes"
  on public.wishes for select
  using (true);

drop policy if exists "Public can insert wishes" on public.wishes;
create policy "Public can insert wishes"
  on public.wishes for insert
  with check (char_length(trim(message)) > 0);

-- Donations: เพิ่มประวัติการสนับสนุนได้ (อ่านไม่ได้เพื่อความเป็นส่วนตัว)
drop policy if exists "Public can record donations" on public.donations;
create policy "Public can record donations"
  on public.donations for insert
  with check (amount > 0);

-- 7) RPC Function สำหรับกดหัวใจ / ส่งดาวอย่างปลอดภัย (Atomic Update)
create or replace function public.adjust_wish_reaction(
  p_wish_id text,
  p_kind text,
  p_delta integer
)
returns table(hearts integer, sparkles integer)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_delta not in (-1, 1) then
    raise exception 'Invalid delta';
  end if;

  if p_kind = 'hearts' then
    update public.wishes
    set hearts = greatest(0, public.wishes.hearts + p_delta)
    where id = p_wish_id;
  elsif p_kind = 'sparkles' then
    update public.wishes
    set sparkles = greatest(0, public.wishes.sparkles + p_delta)
    where id = p_wish_id;
  else
    raise exception 'Invalid reaction kind';
  end if;

  return query
    select w.hearts, w.sparkles from public.wishes w where w.id = p_wish_id;
end;
$$;

grant execute on function public.adjust_wish_reaction(text, text, integer) to anon, authenticated;

-- RPC Function สำหรับอัปเดตธีม/ฉาก/รูปฉากหลังของต้นส่วนตัว
create or replace function public.update_tree_appearance(
  p_tree_id text,
  p_theme text default null,
  p_scene text default null,
  p_custom_bg_url text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_tree_id = 'community' then
    return;
  end if;

  update public.trees
  set
    theme = coalesce(p_theme, theme),
    scene = coalesce(p_scene, scene),
    custom_bg_url = case when p_custom_bg_url = '__CLEAR__' then null else coalesce(p_custom_bg_url, custom_bg_url) end
  where id = p_tree_id;
end;
$$;

grant execute on function public.update_tree_appearance(text, text, text, text) to anon, authenticated;

-- 8) เปิด Realtime ให้ตาราง wishes (เวลาเพื่อนห้อยของขวัญจะเด้งขึ้นสดๆ!)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'wishes'
  ) then
    alter publication supabase_realtime add table public.wishes;
  end if;
end $$;

-- 9) สร้าง Storage Bucket 'backgrounds' สำหรับเก็บรูปฉากหลังที่คนอัปโหลดข้ามเครื่อง
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'backgrounds',
  'backgrounds',
  true,
  3145728,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

drop policy if exists "Public can read backgrounds" on storage.objects;
create policy "Public can read backgrounds"
  on storage.objects for select
  using (bucket_id = 'backgrounds');

drop policy if exists "Public can upload backgrounds" on storage.objects;
create policy "Public can upload backgrounds"
  on storage.objects for insert
  with check (bucket_id = 'backgrounds');
