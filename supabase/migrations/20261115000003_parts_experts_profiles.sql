-- Technician profile details, parts & inventory, expert consultations, evidence access.

-- ---------- technician / expert public details ----------
alter table profiles add column if not exists avatar_url text;
alter table profiles add column if not exists specialty text;
alter table profiles add column if not exists years_experience smallint;
alter table profiles add column if not exists service_area text;

-- Customers may see technicians of the default institution (to choose a preferred technician).
create policy prof_techs_public on profiles for select using (
  role in ('technician', 'expert') and auth.uid() is not null);

-- ---------- parts & inventory ----------
create table inventory_items (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references institutions (id) on delete cascade,
  sku text not null,
  name text not null,
  category text not null,               -- appliance category it fits
  compatible_models text,
  unit_price numeric(10,2) not null default 0,
  stock_qty integer not null default 0 check (stock_qty >= 0),
  reserved_qty integer not null default 0 check (reserved_qty >= 0),
  reorder_level integer not null default 2,
  location text not null default 'Main store',
  photo text,
  created_at timestamptz not null default now(),
  unique (institution_id, sku)
);

create table repair_parts (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null references repair_requests (id) on delete cascade,
  item_id uuid not null references inventory_items (id),
  qty integer not null default 1 check (qty > 0),
  status text not null default 'reserved' check (status in ('reserved', 'used', 'released')),
  technician_id uuid not null references profiles (id),
  created_at timestamptz not null default now()
);
create index on repair_parts (repair_id);

alter table inventory_items enable row level security;
alter table repair_parts enable row level security;
create policy inv_inst on inventory_items for select using (institution_id = my_institution());
create policy rp_view on repair_parts for select using (can_view_repair(repair_id));

-- ---------- expert consultations ----------
create table expert_consultations (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null references repair_requests (id) on delete cascade,
  technician_id uuid not null references profiles (id),
  expert_id uuid references profiles (id),
  question text not null,
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at timestamptz not null default now()
);
create table expert_messages (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references expert_consultations (id) on delete cascade,
  author_id uuid not null references profiles (id),
  text text not null,
  created_at timestamptz not null default now()
);
create index on expert_consultations (repair_id);
create index on expert_messages (consultation_id, created_at);

alter table expert_consultations enable row level security;
alter table expert_messages enable row level security;
create policy ec_view on expert_consultations for select using (
  technician_id = auth.uid() or expert_id = auth.uid() or can_view_repair(repair_id));
create policy em_view on expert_messages for select using (exists (
  select 1 from expert_consultations c where c.id = consultation_id
    and (c.technician_id = auth.uid() or c.expert_id = auth.uid() or can_view_repair(c.repair_id))));

-- experts can see repairs they are consulted on
create or replace function public.can_view_repair(rid uuid) returns boolean
language sql stable security definer set search_path = public as
$$
  select exists (
    select 1 from repair_requests r
    where r.id = rid and (
      r.customer_id = auth.uid()
      or r.assigned_technician_id = auth.uid()
      or (my_role() = 'admin' and r.institution_id = my_institution())
      or (my_role() = 'technician' and r.institution_id = my_institution()
          and r.assigned_technician_id is null and r.status = 'ready_for_technician')
      or exists (select 1 from expert_consultations c where c.repair_id = r.id and c.expert_id = auth.uid())
    )
  )
$$;

alter publication supabase_realtime add table expert_messages, repair_parts, inventory_items;
