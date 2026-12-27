-- The owner address is configured separately, never committed.
create schema lift_private;
revoke all on schema lift_private from public, anon, authenticated;
create table lift_private.owner (
 singleton boolean primary key default true check(singleton),
 email text unique not null,
 uid uuid unique references auth.users(id) on delete restrict
);
alter table lift_private.owner enable row level security;
create function lift_private.restrict_signup() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if not exists (select from lift_private.owner where email=lower(new.email)
     and (uid is null or uid=new.id)) then
   raise exception 'Registration closed';
 end if;
 if new.email_confirmed_at is not null then
   update lift_private.owner set uid=new.id where uid is null and email=lower(new.email);
 end if;
 return new;
end $$;
revoke all on function lift_private.restrict_signup() from public,anon,authenticated;
create trigger lift_owner after insert or update of email,email_confirmed_at on auth.users
 for each row execute function lift_private.restrict_signup();

create function lift_private.is_owner() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from lift_private.owner where uid=(select auth.uid()))
$$;
revoke all on function lift_private.is_owner() from public,anon;
grant usage on schema lift_private to authenticated;
grant execute on function lift_private.is_owner() to authenticated;

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  name text not null check (btrim(name) <> ''),
  primary_muscle text not null,
  secondary_muscles text[] not null default '{}',
  equipment text not null,
  exercise_type text not null check (exercise_type in ('Load','Bodyweight','Weighted','Assisted')),
  default_sets integer not null check(default_sets > 0),
  min_reps integer not null check(min_reps > 0),
  max_reps integer not null check(max_reps >= min_reps),
  weight_increment numeric not null check(weight_increment > 0),
  is_custom boolean not null default false,
  is_favorite boolean not null default false,
  is_archived boolean not null default false,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,id)
);
alter table public.exercises enable row level security;
revoke all on public.exercises from public,anon,authenticated;
grant select,insert,update,delete on public.exercises to authenticated;
create policy owner_only on public.exercises for all to authenticated
 using ((select lift_private.is_owner()) and user_id=(select auth.uid()))
 with check ((select lift_private.is_owner()) and user_id=(select auth.uid()));

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  name text not null,
  description text not null default '',
  weekly_frequency integer not null check(weekly_frequency between 1 and 7),
  training_days integer[] not null,
  is_active boolean not null default true,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,id)
);
alter table public.programs enable row level security;
revoke all on public.programs from public,anon,authenticated;
grant select,insert,update,delete on public.programs to authenticated;
create policy owner_only on public.programs for all to authenticated
 using ((select lift_private.is_owner()) and user_id=(select auth.uid()))
 with check ((select lift_private.is_owner()) and user_id=(select auth.uid()));

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  program_id uuid,
  name text not null,
  exercise_order integer not null,
  training_days integer[] not null default '{}',
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,id),
  foreign key (user_id,program_id) references public.programs(user_id,id) deferrable initially deferred
);
create index on public.routines(user_id,program_id);
alter table public.routines enable row level security;
revoke all on public.routines from public,anon,authenticated;
grant select,insert,update,delete on public.routines to authenticated;
create policy owner_only on public.routines for all to authenticated
 using ((select lift_private.is_owner()) and user_id=(select auth.uid()))
 with check ((select lift_private.is_owner()) and user_id=(select auth.uid()));

create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  routine_id uuid not null,
  exercise_id uuid not null,
  position integer not null check(position >= 0),
  target_sets integer not null check(target_sets > 0),
  target_reps jsonb not null check(jsonb_array_length(target_reps) = target_sets),
  target_weights jsonb not null check(jsonb_array_length(target_weights) = target_sets),
  weight_increment numeric not null check(weight_increment > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,id),
  foreign key (user_id,exercise_id) references public.exercises(user_id,id) deferrable initially deferred,
  foreign key (user_id,routine_id) references public.routines(user_id,id) deferrable initially deferred,
  unique(user_id,routine_id,position) deferrable initially deferred
);
create index on public.routine_exercises(user_id,exercise_id);
alter table public.routine_exercises enable row level security;
revoke all on public.routine_exercises from public,anon,authenticated;
grant select,insert,update,delete on public.routine_exercises to authenticated;
create policy owner_only on public.routine_exercises for all to authenticated
 using ((select lift_private.is_owner()) and user_id=(select auth.uid()))
 with check ((select lift_private.is_owner()) and user_id=(select auth.uid()));

create table public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  exercise_id uuid not null,
  routine_id uuid,
  exercise_name_snapshot text not null,
  log_date date not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,id),
  foreign key (user_id,exercise_id) references public.exercises(user_id,id) deferrable initially deferred,
  foreign key (user_id,routine_id) references public.routines(user_id,id) deferrable initially deferred,
  unique(user_id,exercise_id,log_date) deferrable initially deferred
);
create index on public.exercise_logs(user_id,routine_id);
alter table public.exercise_logs enable row level security;
revoke all on public.exercise_logs from public,anon,authenticated;
grant select,insert,update,delete on public.exercise_logs to authenticated;
create policy owner_only on public.exercise_logs for all to authenticated
 using ((select lift_private.is_owner()) and user_id=(select auth.uid()))
 with check ((select lift_private.is_owner()) and user_id=(select auth.uid()));

create table public.set_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  exercise_log_id uuid not null,
  set_number integer not null check(set_number > 0),
  weight_kg numeric not null check(weight_kg >= 0),
  reps integer not null check(reps > 0),
  set_type text not null check(set_type in ('working','warmup')),
  additional_weight numeric not null default 0 check(additional_weight >= 0),
  assistance_weight numeric not null default 0 check(assistance_weight >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,id),
  foreign key (user_id,exercise_log_id) references public.exercise_logs(user_id,id) deferrable initially deferred,
  unique(user_id,exercise_log_id,set_number) deferrable initially deferred
);
alter table public.set_logs enable row level security;
revoke all on public.set_logs from public,anon,authenticated;
grant select,insert,update,delete on public.set_logs to authenticated;
create policy owner_only on public.set_logs for all to authenticated
 using ((select lift_private.is_owner()) and user_id=(select auth.uid()))
 with check ((select lift_private.is_owner()) and user_id=(select auth.uid()));

create table public.body_weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  weight_kg numeric not null check(weight_kg > 0),
  recorded_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,id),
  unique(user_id,recorded_date) deferrable initially deferred
);
alter table public.body_weight_logs enable row level security;
revoke all on public.body_weight_logs from public,anon,authenticated;
grant select,insert,update,delete on public.body_weight_logs to authenticated;
create policy owner_only on public.body_weight_logs for all to authenticated
 using ((select lift_private.is_owner()) and user_id=(select auth.uid()))
 with check ((select lift_private.is_owner()) and user_id=(select auth.uid()));

create table public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  display_name text not null,
  weight_unit text not null check(weight_unit in ('kg','lb')),
  theme text not null check(theme in ('Dark','Light','System')),
  weekly_goal integer not null check(weekly_goal between 1 and 7),
  target_body_weight numeric check(target_body_weight > 0),
  preferences jsonb not null,
  revision uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,id),
  unique(user_id)
);
alter table public.user_preferences enable row level security;
revoke all on public.user_preferences from public,anon,authenticated;
grant select,insert,update,delete on public.user_preferences to authenticated;
create policy owner_only on public.user_preferences for all to authenticated
 using ((select lift_private.is_owner()) and user_id=(select auth.uid()))
 with check ((select lift_private.is_owner()) and user_id=(select auth.uid()));
create index on public.exercise_logs(user_id,log_date desc);

-- One transaction per durable batch. A lost response can be retried safely.
create function public.sync_liftlog(expected uuid, token uuid, changes jsonb)
returns text language plpgsql security invoker set search_path='' as $$
declare
  current_revision uuid;
  owner_id uuid := auth.uid();
  t text;
  fields text;
  assignments text;
begin
 if not lift_private.is_owner() or token is null then raise exception 'Private account'; end if;
 perform pg_advisory_xact_lock(hashtextextended(owner_id::text,0));
 select revision into current_revision from public.user_preferences where user_id=owner_id;
 if current_revision=token then return 'ok'; end if;
 if current_revision is distinct from expected then return 'conflict'; end if;
 foreach t in array array['exercises','programs','routines','routine_exercises','exercise_logs','set_logs','body_weight_logs','user_preferences'] loop
   if t <> 'user_preferences' and changes->t ? 'remove' then
     execute format('delete from public.%I where user_id=$1 and id in
      (select value::uuid from jsonb_array_elements_text($2))',t)
       using owner_id, changes->t->'remove';
   end if;
   if jsonb_array_length(changes->t->'put') > 0 then
     -- Only columns from the fixed list of tables can enter dynamic SQL.
     select string_agg(quote_ident(attname),','),
            string_agg(format('%I=excluded.%I',attname,attname),',')
       into fields,assignments from pg_attribute
       where attrelid=format('public.%I',t)::regclass and attnum>0 and not attisdropped
         and attname not in ('user_id','id','created_at','updated_at','revision');
     execute format('insert into public.%1$I (user_id,id,%2$s)
       select $1,id,%2$s from jsonb_populate_recordset(null::public.%1$I,$2)
       on conflict (id) do update set updated_at=now(), %3$s',t,fields,assignments)
       using owner_id,changes->t->'put';
   end if;
 end loop;
 update public.user_preferences set revision=token,updated_at=now() where user_id=owner_id;
 if not found then raise exception 'Missing settings'; end if;
 return 'ok';
end $$;
create function public.read_liftlog(known uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare rev uuid; result jsonb; rows_json jsonb; t text;
begin
 if not lift_private.is_owner() then raise exception 'Private account'; end if;
 select revision into rev from public.user_preferences where user_id=auth.uid();
 if rev is null then return '{"empty":true}'; end if;
 if rev=known then return '{"unchanged":true}'; end if;
 result:=jsonb_build_object('revision',rev);
 foreach t in array array['exercises','programs','routines','routine_exercises','exercise_logs','set_logs','body_weight_logs','user_preferences'] loop
   execute format('select coalesce(jsonb_agg(to_jsonb(r) - array[''user_id'',''created_at'',''updated_at'',''revision''] order by r.created_at,r.id),''[]'') from public.%I r where user_id=$1',t) into rows_json using auth.uid();
   result:=result||jsonb_build_object(t,rows_json);
 end loop;
 return result;
end $$;
revoke all on function public.read_liftlog(uuid),public.sync_liftlog(uuid,uuid,jsonb) from public,anon;
grant execute on function public.read_liftlog(uuid),public.sync_liftlog(uuid,uuid,jsonb) to authenticated;
