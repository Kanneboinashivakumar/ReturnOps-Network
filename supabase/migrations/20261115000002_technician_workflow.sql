-- Technician workflow: job queue visibility, work log, quality checks.

-- Technicians can see unassigned, ready cases in their institution's queue (to accept them).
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
    )
  )
$$;

-- Human work log for a repair. Every entry is attributed and provenance-labelled.
create table repair_work_log (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null references repair_requests (id) on delete cascade,
  author_id uuid not null references profiles (id),
  kind text not null check (kind in ('observation', 'root_cause', 'action', 'part', 'test', 'expert_advice', 'note')),
  text text not null,
  provenance provenance not null default 'technician_observed',
  audio_path text,                     -- optional Prisma-transcribed voice note
  created_at timestamptz not null default now()
);
create index on repair_work_log (repair_id, created_at);

create table quality_checks (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null references repair_requests (id) on delete cascade,
  check_name text not null,
  passed boolean,
  confirmed_by uuid references profiles (id),
  confirmed_at timestamptz,
  unique (repair_id, check_name)
);

alter table repair_work_log enable row level security;
alter table quality_checks enable row level security;
create policy wl_view on repair_work_log for select using (can_view_repair(repair_id));
create policy qc_view on quality_checks for select using (can_view_repair(repair_id));

alter publication supabase_realtime add table repair_work_log;
