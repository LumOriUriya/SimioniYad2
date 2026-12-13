-- Second-hand boutique demo: schema simioni_yad2 in "LumOU DB". Run once in the Supabase SQL editor. Safe to re-run.
-- Public: read active products + settings. Only LumOriUriya@gmail.com can write (RLS).
-- After running: Project Settings → API → "Exposed schemas" must include simioni_yad2.

create schema if not exists simioni_yad2;

create table if not exists simioni_yad2.products (
  id          bigint generated always as identity primary key,
  name        text not null,
  brand       text not null default '',
  category    text not null default 'jackets' check (category in ('jackets','pants','tops','dresses','bags','jewelry')),
  size        text not null default '',
  condition   text not null default '',
  price       integer check (price is null or price >= 0),   -- null = price on request
  status      text not null default 'available' check (status in ('available','reserved','sold')),
  "desc"      text not null default '',
  images      text[] not null default '{}',
  sort        integer not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table simioni_yad2.products enable row level security;
drop policy if exists "public read active" on simioni_yad2.products;
create policy "public read active" on simioni_yad2.products for select to anon, authenticated
  using (active or lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');
drop policy if exists "lumou admin write" on simioni_yad2.products;
create policy "lumou admin write" on simioni_yad2.products for all to authenticated
  using (lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');

create table if not exists simioni_yad2.settings (
  id          smallint primary key default 1 check (id = 1),
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
alter table simioni_yad2.settings enable row level security;
drop policy if exists "public read" on simioni_yad2.settings;
create policy "public read" on simioni_yad2.settings for select to anon, authenticated using (true);
drop policy if exists "lumou admin write" on simioni_yad2.settings;
create policy "lumou admin write" on simioni_yad2.settings for all to authenticated
  using (lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');

grant usage on schema simioni_yad2 to anon, authenticated;
grant select on simioni_yad2.products, simioni_yad2.settings to anon;
grant select, insert, update, delete on simioni_yad2.products to authenticated;
grant select, insert, update on simioni_yad2.settings to authenticated;
grant usage on all sequences in schema simioni_yad2 to authenticated;

-- photo bucket: public read, admin-only write
insert into storage.buckets (id, name, public) values ('simioni-yad2', 'simioni-yad2', true) on conflict (id) do nothing;
drop policy if exists "simioni admin select" on storage.objects;
drop policy if exists "simioni admin insert" on storage.objects;
drop policy if exists "simioni admin update" on storage.objects;
drop policy if exists "simioni admin delete" on storage.objects;
create policy "simioni admin select" on storage.objects for select to authenticated
  using (bucket_id = 'simioni-yad2' and lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');
create policy "simioni admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'simioni-yad2' and lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');
create policy "simioni admin update" on storage.objects for update to authenticated
  using (bucket_id = 'simioni-yad2' and lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');
create policy "simioni admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'simioni-yad2' and lower(auth.jwt() ->> 'email') = 'lumoriuriya@gmail.com');

notify pgrst, 'reload schema';
