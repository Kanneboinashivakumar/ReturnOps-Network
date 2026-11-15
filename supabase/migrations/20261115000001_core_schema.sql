-- RepairOps Network — core schema (customer workspace + shared repair engine)
-- Roles: customer, technician, expert, admin (institution admin).

create extension if not exists pgcrypto;

-- ---------- enums ----------
create type app_role as enum ('customer', 'technician', 'expert', 'admin');
create type repair_status as enum (
  'draft', 'intake_processing', 'awaiting_customer_information', 'ready_for_technician',
  'assigned', 'under_investigation', 'awaiting_expert', 'awaiting_parts', 'repair_in_progress',
  'awaiting_quality_check', 'awaiting_customer_confirmation', 'completed_verified',
  'closed_unverified', 'cancelled'
);
create type provenance as enum (
  'customer_reported', 'customer_confirmed', 'technician_observed', 'technician_confirmed',
  'expert_advice', 'ai_generated', 'source_document', 'system_event'
);

-- ---------- institutions & profiles ----------
create table institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index institutions_one_default on institutions (is_default) where is_default;

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  role app_role not null default 'customer',
  institution_id uuid references institutions (id),
  preferred_language text not null default 'en-IN',
  address text,
  city text,
  notify_email boolean not null default true,
  notify_push boolean not null default true,
  voice_replies boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on profiles (institution_id);

-- ---------- helper functions (security definer, avoid RLS recursion) ----------
create or replace function public.my_role() returns app_role
language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() $$;

create or replace function public.my_institution() returns uuid
language sql stable security definer set search_path = public as
$$ select institution_id from profiles where id = auth.uid() $$;

-- ---------- appliances ----------
create table appliances (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles (id) on delete cascade,
  category text not null,            -- washing_machine, refrigerator, air_conditioner, ...
  brand text not null,
  model text,
  serial_number text,
  nickname text,
  location text,                     -- e.g. "Utility area"
  capacity text,
  purchase_date date,
  purchase_price numeric(12,2),
  retailer text,
  invoice_number text,
  warranty_provider text,
  warranty_type text,
  warranty_expiry date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on appliances (owner_id);

create table appliance_documents (
  id uuid primary key default gen_random_uuid(),
  appliance_id uuid not null references appliances (id) on delete cascade,
  owner_id uuid not null references profiles (id) on delete cascade,
  kind text not null default 'invoice',   -- invoice, warranty_card, manual, photo
  storage_path text not null,
  file_name text not null,
  media_type text not null,
  size_bytes integer not null,
  created_at timestamptz not null default now()
);
create index on appliance_documents (appliance_id);

-- ---------- repair requests ----------
create sequence repair_code_seq start 10001;

create table repair_requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('RP-' || nextval('repair_code_seq')),
  customer_id uuid not null references profiles (id) on delete cascade,
  appliance_id uuid not null references appliances (id) on delete restrict,
  institution_id uuid references institutions (id),
  assigned_technician_id uuid references profiles (id),
  title text not null,
  description text not null default '',
  input_mode text not null default 'text' check (input_mode in ('text', 'voice', 'photo')),
  language text not null default 'en-IN',
  urgency text not null default 'normal' check (urgency in ('low', 'normal', 'high')),
  status repair_status not null default 'intake_processing',
  case_brief jsonb,                       -- validated AI technician brief (ai_generated)
  scheduled_at timestamptz,
  visit_address text,
  idempotency_key text unique,
  updated_by uuid references profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index on repair_requests (customer_id, created_at desc);
create index on repair_requests (institution_id, status);
create index on repair_requests (assigned_technician_id, status);
create index on repair_requests (appliance_id);

create table repair_status_history (
  id bigint generated always as identity primary key,
  repair_id uuid not null references repair_requests (id) on delete cascade,
  from_status repair_status,
  to_status repair_status not null,
  actor_id uuid references profiles (id),
  note text,
  created_at timestamptz not null default now()
);
create index on repair_status_history (repair_id, created_at);

create table repair_evidence (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null references repair_requests (id) on delete cascade,
  uploaded_by uuid not null references profiles (id),
  storage_path text not null,
  media_type text not null,
  size_bytes integer not null,
  description text,
  provenance provenance not null default 'customer_reported',
  created_at timestamptz not null default now()
);
create index on repair_evidence (repair_id);

create table repair_reviews (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null unique references repair_requests (id) on delete cascade,
  customer_id uuid not null references profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

-- ---------- AI ----------
create table ai_conversations (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null references repair_requests (id) on delete cascade,
  language text not null,
  state text not null default 'awaiting_customer_answer'
    check (state in ('awaiting_audio','transcribing','transcript_review','reasoning',
      'awaiting_customer_answer','generating_speech','ready_for_technician','provider_error','cancelled')),
  turn_count integer not null default 0,
  max_turns integer not null default 5,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on ai_conversations (repair_id);

create table ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references ai_conversations (id) on delete cascade,
  repair_id uuid not null references repair_requests (id) on delete cascade,
  role text not null check (role in ('customer', 'assistant')),
  text text not null,
  original_transcript text,          -- Prisma output before customer correction
  input_mode text not null default 'text',
  language text,
  audio_path text,                   -- customer recording (storage: audio bucket)
  tts_audio_path text,               -- Timbre output (storage: audio bucket)
  quick_replies jsonb,
  provenance provenance not null,
  created_at timestamptz not null default now()
);
create index on ai_messages (conversation_id, created_at);

create table ai_investigations (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid not null references repair_requests (id) on delete cascade,
  conversation_id uuid references ai_conversations (id) on delete cascade,
  turn integer not null,
  kind text not null default 'turn' check (kind in ('turn', 'case_brief')),
  output jsonb not null,             -- schema-validated
  provider text not null,
  model text not null,
  prompt_version text not null,
  created_at timestamptz not null default now()
);
create index on ai_investigations (repair_id, created_at);

create table ai_model_runs (
  id uuid primary key default gen_random_uuid(),
  repair_id uuid references repair_requests (id) on delete set null,
  conversation_id uuid references ai_conversations (id) on delete set null,
  actor_id uuid references profiles (id),
  provider text not null,            -- gnani | google
  model text not null,               -- prisma-v3.0 | gemini-* | timbre-v3.0
  task text not null check (task in ('stt', 'reasoning', 'tts')),
  language text,
  status text not null check (status in ('success', 'error')),
  latency_ms integer,
  request_meta jsonb,
  response_meta jsonb,
  error jsonb,
  created_at timestamptz not null default now()
);
create index on ai_model_runs (repair_id);
create index on ai_model_runs (created_at desc);

-- ---------- passport, notifications, support, audit ----------
create table passport_events (
  id uuid primary key default gen_random_uuid(),
  appliance_id uuid not null references appliances (id) on delete cascade,
  repair_id uuid references repair_requests (id) on delete set null,
  event_type text not null,          -- registered, repair_reported, ai_investigation, case_brief, assigned, repaired, verified
  summary text not null,
  provenance provenance not null,
  actor_id uuid references profiles (id),
  created_at timestamptz not null default now()
);
create index on passport_events (appliance_id, created_at desc);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  type text not null,                -- repair_update, ai, system, assignment
  title text not null,
  body text not null default '',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notifications (user_id, created_at desc);

create table support_tickets (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('TK-' || substr(md5(gen_random_uuid()::text), 1, 6)),
  user_id uuid not null references profiles (id) on delete cascade,
  repair_id uuid references repair_requests (id) on delete set null,
  category text not null default 'general',
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  created_at timestamptz not null default now()
);
create index on support_tickets (user_id, created_at desc);

create table audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles (id),
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- ---------- triggers ----------
create or replace function public.touch_updated_at() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;
create trigger t_profiles_upd before update on profiles for each row execute function touch_updated_at();
create trigger t_appliances_upd before update on appliances for each row execute function touch_updated_at();
create trigger t_repairs_upd before update on repair_requests for each row execute function touch_updated_at();
create trigger t_conv_upd before update on ai_conversations for each row execute function touch_updated_at();

-- New auth user -> profile. Self-signup may choose customer or technician;
-- 'admin' self-signup creates its own institution (scoped by RLS). Experts are invited (seeded).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as
$$
declare
  r app_role := 'customer';
  inst uuid;
  wanted text := coalesce(new.raw_user_meta_data ->> 'role', 'customer');
begin
  if wanted in ('customer', 'technician', 'admin') then r := wanted::app_role; end if;
  if r = 'admin' then
    insert into institutions (name)
      values (coalesce(nullif(new.raw_user_meta_data ->> 'institution_name', ''), 'My Service Centre'))
      returning id into inst;
  elsif r = 'technician' then
    select id into inst from institutions where is_default limit 1;
  end if;
  insert into profiles (id, full_name, email, phone, role, institution_id, preferred_language)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email,
    new.raw_user_meta_data ->> 'phone',
    r, inst,
    coalesce(new.raw_user_meta_data ->> 'preferred_language', 'en-IN')
  );
  return new;
end
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Status changes are recorded automatically (actor = auth.uid(), else updated_by set by server routes).
create or replace function public.log_repair_status() returns trigger
language plpgsql security definer set search_path = public as
$$
declare actor uuid := coalesce(auth.uid(), new.updated_by, new.customer_id);
begin
  if tg_op = 'INSERT' then
    insert into repair_status_history (repair_id, from_status, to_status, actor_id, note)
      values (new.id, null, new.status, actor, 'Repair request created');
  elsif new.status is distinct from old.status then
    insert into repair_status_history (repair_id, from_status, to_status, actor_id)
      values (new.id, old.status, new.status, actor);
  end if;
  return new;
end
$$;
create trigger t_repair_status after insert or update of status on repair_requests
  for each row execute function public.log_repair_status();

-- ---------- RLS ----------
alter table institutions enable row level security;
alter table profiles enable row level security;
alter table appliances enable row level security;
alter table appliance_documents enable row level security;
alter table repair_requests enable row level security;
alter table repair_status_history enable row level security;
alter table repair_evidence enable row level security;
alter table repair_reviews enable row level security;
alter table ai_conversations enable row level security;
alter table ai_messages enable row level security;
alter table ai_investigations enable row level security;
alter table ai_model_runs enable row level security;
alter table passport_events enable row level security;
alter table notifications enable row level security;
alter table support_tickets enable row level security;
alter table audit_logs enable row level security;

-- Can the current user see this repair? customer owner / assigned technician / admin of institution.
create or replace function public.can_view_repair(rid uuid) returns boolean
language sql stable security definer set search_path = public as
$$
  select exists (
    select 1 from repair_requests r
    where r.id = rid and (
      r.customer_id = auth.uid()
      or r.assigned_technician_id = auth.uid()
      or (my_role() = 'admin' and r.institution_id = my_institution())
    )
  )
$$;

create policy inst_read on institutions for select using (id = my_institution() or is_default);

create policy prof_self on profiles for select using (id = auth.uid());
create policy prof_self_upd on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = my_role() and institution_id is not distinct from my_institution());
create policy prof_inst on profiles for select using (
  my_role() = 'admin' and institution_id = my_institution());
create policy prof_related on profiles for select using (exists (
  select 1 from repair_requests r where
    (r.customer_id = profiles.id and (r.assigned_technician_id = auth.uid()
       or (my_role() = 'admin' and r.institution_id = my_institution())))
    or (r.assigned_technician_id = profiles.id and r.customer_id = auth.uid())));

create policy app_owner on appliances for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy app_related on appliances for select using (exists (
  select 1 from repair_requests r where r.appliance_id = appliances.id and can_view_repair(r.id)));

create policy doc_owner on appliance_documents for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy rr_view on repair_requests for select using (can_view_repair(id));
create policy rr_insert on repair_requests for insert with check (
  customer_id = auth.uid() and exists (select 1 from appliances a where a.id = appliance_id and a.owner_id = auth.uid()));
-- updates (status transitions, assignment) go through server routes using the service role after authorization.

create policy rsh_view on repair_status_history for select using (can_view_repair(repair_id));
create policy ev_view on repair_evidence for select using (can_view_repair(repair_id));
create policy rev_view on repair_reviews for select using (can_view_repair(repair_id));
create policy rev_ins on repair_reviews for insert with check (customer_id = auth.uid() and exists (
  select 1 from repair_requests r where r.id = repair_id and r.customer_id = auth.uid()));
create policy conv_view on ai_conversations for select using (can_view_repair(repair_id));
create policy msg_view on ai_messages for select using (can_view_repair(repair_id));
create policy inv_view on ai_investigations for select using (can_view_repair(repair_id));
create policy runs_view on ai_model_runs for select using (
  (repair_id is not null and can_view_repair(repair_id)) or actor_id = auth.uid());

create policy pe_view on passport_events for select using (
  exists (select 1 from appliances a where a.id = appliance_id and a.owner_id = auth.uid())
  or (repair_id is not null and can_view_repair(repair_id)));

create policy notif_own on notifications for select using (user_id = auth.uid());
create policy notif_upd on notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notif_del on notifications for delete using (user_id = auth.uid());

create policy tk_own on support_tickets for select using (user_id = auth.uid());
create policy tk_ins on support_tickets for insert with check (user_id = auth.uid());

create policy audit_admin on audit_logs for select using (my_role() = 'admin');

-- ---------- storage (private buckets; paths start with owner uid) ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('audio', 'audio', false, 10485760), ('documents', 'documents', false, 10485760), ('evidence', 'evidence', false, 10485760)
on conflict (id) do nothing;

create policy "own folder read" on storage.objects for select
  using (bucket_id in ('audio', 'documents', 'evidence') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder write" on storage.objects for insert
  with check (bucket_id in ('documents', 'evidence') and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- realtime ----------
alter publication supabase_realtime add table repair_requests, repair_status_history, notifications, ai_messages;

-- ---------- default institution (receives customer requests until routing rules exist) ----------
insert into institutions (name, is_default) values ('RepairOps Demo Service Centre', true);
