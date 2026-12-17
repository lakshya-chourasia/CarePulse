-- One-time installation on a new CarePulse database, as the database owner.
-- The final row contains two secrets. Store only in server-side environment variables.
begin;
create temporary table setup_values on commit drop as
select encode(extensions.gen_random_bytes(32),'hex') as db_password,
       encode(extensions.gen_random_bytes(48),'hex') as jwt_secret;
do $$
declare cred text;
begin
  select db_password into cred from setup_values;
  execute format('create role carepulse_app login noinherit password %L',cred);
end $$;
create table public.users (
 id serial primary key, uid text not null unique, name text not null,
 email text not null, password_hash text, auth_provider text not null default 'jwt',
 created_at timestamp not null default now(), unique(email,auth_provider)
);
create table public.patients (
 id serial primary key, created_by_id integer not null references public.users on delete cascade,
 name text not null, age integer not null, gender text not null, email text, phone text not null,
 address text not null, blood_group text, medical_history text,
 created_at timestamp not null default now(), updated_at timestamp not null default now()
);
create table public.doctors (
 id serial primary key, created_by_id integer references public.users on delete set null,
 name text not null, email text not null unique, phone text not null, specialization text not null,
 license_number text not null unique, experience_years integer not null default 0, hospital_name text,
 created_at timestamp not null default now(), updated_at timestamp not null default now()
);
create table public.patient_doctor_mappings (
 id serial primary key, patient_id integer not null references public.patients on delete cascade,
 doctor_id integer not null references public.doctors on delete cascade,
 assigned_by_id integer references public.users on delete set null, notes text,
 assigned_at timestamp not null default now(), unique(patient_id,doctor_id)
);
create index patients_owner_idx on public.patients(created_by_id);
create index doctors_owner_idx on public.doctors(created_by_id);
create index mappings_doctor_idx on public.patient_doctor_mappings(doctor_id);
grant usage on schema public to carepulse_app;
do $$
declare t text;
begin
 foreach t in array array['users','patients','doctors','patient_doctor_mappings'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant select,insert,update,delete on public.%I to carepulse_app',t);
  execute format('grant usage on sequence public.%I to carepulse_app',t||'_id_seq');
  execute format('create policy server_only on public.%I for all to carepulse_app using (true) with check (true)',t);
 end loop;
end $$;
revoke delete on public.users from carepulse_app;
select * from setup_values;
commit;
