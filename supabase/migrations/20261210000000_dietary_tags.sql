-- =============================================================================
-- Phase C1 — Allergènes et régimes
-- dietary_tags: every tag is either an allergen ("contains") or a diet
-- ("suitable for"). menu_item_tags links dishes to tags.
-- Public read only; admins manage the assignments.
-- =============================================================================

create table if not exists public.dietary_tags (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z_]{2,40}$'),
  kind text not null check (kind in ('allergen', 'diet')),
  name_fr text not null check (char_length(name_fr) between 1 and 60),
  name_ar text not null check (char_length(name_ar) between 1 and 60),
  name_en text not null check (char_length(name_en) between 1 and 60),
  position integer not null default 0 check (position >= 0)
);

create table if not exists public.menu_item_tags (
  menu_item_id uuid not null references public.menu_items (id) on delete cascade,
  tag_id uuid not null references public.dietary_tags (id) on delete cascade,
  primary key (menu_item_id, tag_id)
);

create index if not exists menu_item_tags_tag_id_idx
  on public.menu_item_tags (tag_id);

alter table public.dietary_tags enable row level security;
alter table public.menu_item_tags enable row level security;

drop policy if exists dietary_tags_public_read on public.dietary_tags;
create policy dietary_tags_public_read
on public.dietary_tags for select
to anon, authenticated
using (true);

drop policy if exists dietary_tags_admin_write on public.dietary_tags;
create policy dietary_tags_admin_write
on public.dietary_tags for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists menu_item_tags_public_read on public.menu_item_tags;
create policy menu_item_tags_public_read
on public.menu_item_tags for select
to anon, authenticated
using (true);

drop policy if exists menu_item_tags_admin_write on public.menu_item_tags;
create policy menu_item_tags_admin_write
on public.menu_item_tags for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

revoke all on public.dietary_tags from anon, authenticated;
grant select on public.dietary_tags to anon, authenticated;
grant insert, update, delete on public.dietary_tags to authenticated;

revoke all on public.menu_item_tags from anon, authenticated;
grant select on public.menu_item_tags to anon, authenticated;
grant insert, update, delete on public.menu_item_tags to authenticated;

-- Reference tags requested by the user study. Idempotent: names are refreshed,
-- ids (and therefore existing links) are preserved.
insert into public.dietary_tags (code, kind, name_fr, name_ar, name_en, position)
values
  ('gluten', 'allergen', 'Gluten', 'غلوتين', 'Gluten', 10),
  ('lactose', 'allergen', 'Lactose', 'لاكتوز', 'Lactose', 20),
  ('peanuts', 'allergen', 'Arachides', 'فول سوداني', 'Peanuts', 30),
  ('tree_nuts', 'allergen', 'Fruits à coque', 'مكسرات', 'Tree nuts', 40),
  ('eggs', 'allergen', 'Œufs', 'بيض', 'Eggs', 50),
  ('fish', 'allergen', 'Poisson', 'سمك', 'Fish', 60),
  ('sesame', 'allergen', 'Sésame', 'سمسم', 'Sesame', 70),
  ('vegetarian', 'diet', 'Végétarien', 'نباتي', 'Vegetarian', 100),
  ('vegan', 'diet', 'Végan', 'نباتي صرف', 'Vegan', 110),
  ('halal', 'diet', 'Halal', 'حلال', 'Halal', 120),
  ('spicy', 'diet', 'Épicé', 'حار', 'Spicy', 130)
on conflict (code) do update set
  kind = excluded.kind,
  name_fr = excluded.name_fr,
  name_ar = excluded.name_ar,
  name_en = excluded.name_en,
  position = excluded.position;

notify pgrst, 'reload schema';
