-- Applicato il 30-11-2026 al progetto oakvx-magazzino (migrazione "profili_e_gettoni").
-- Profili pubblici del Magazzino: nome, avatar, saldo. L'email resta in auth.users.
create table public.profili (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null unique check (char_length(nome) between 3 and 20 and nome ~ '^[A-Za-z0-9_.]+$'),
  avatar jsonb not null default '{}'::jsonb check (pg_column_size(avatar) < 2048),
  saldo integer not null default 1000 check (saldo >= 0),
  in_gioco integer not null default 0 check (in_gioco >= 0),
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now()
);
alter table public.profili enable row level security;
create policy "profili leggibili da tutti" on public.profili for select to anon, authenticated using (true);
create policy "ognuno modifica il suo profilo" on public.profili
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke insert, update, delete on public.profili from anon, authenticated;
grant update (nome, avatar) on public.profili to authenticated;

create table public.movimenti (
  id bigint generated always as identity primary key,
  utente uuid not null references public.profili(id) on delete cascade,
  delta integer not null,
  motivo text not null,
  saldo_dopo integer not null,
  creato_il timestamptz not null default now()
);
create index movimenti_utente_idx on public.movimenti (utente, creato_il desc);
alter table public.movimenti enable row level security;
create policy "ognuno vede i suoi movimenti" on public.movimenti for select to authenticated using ((select auth.uid()) = utente);
revoke insert, update, delete on public.movimenti from anon, authenticated;

create or replace function public.tocca_aggiornato() returns trigger language plpgsql set search_path = '' as $$
begin new.aggiornato_il := now(); return new; end; $$;
create trigger profili_aggiornato before update on public.profili for each row execute function public.tocca_aggiornato();

create or replace function public.nuovo_profilo() returns trigger language plpgsql security definer set search_path = '' as $$
declare base text;
begin
  base := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'nome', new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'giocatore'), '[^A-Za-z0-9_.]', '', 'g'));
  if char_length(base) < 3 then base := 'giocatore'; end if;
  base := left(base, 14);
  insert into public.profili (id, nome) values (new.id, base || '_' || substr(replace(new.id::text, '-', ''), 1, 5));
  return new;
end; $$;
create trigger alla_registrazione after insert on auth.users for each row execute function public.nuovo_profilo();

create or replace function public.punta(quanto integer) returns integer language plpgsql security definer set search_path = '' as $$
declare s integer;
begin
  if (select auth.uid()) is null then raise exception 'serve il login'; end if;
  if quanto is null or quanto < 1 or quanto > 10000 then raise exception 'puntata non valida'; end if;
  update public.profili set saldo = saldo - quanto, in_gioco = in_gioco + quanto
    where id = (select auth.uid()) and saldo >= quanto returning saldo into s;
  if s is null then raise exception 'saldo insufficiente'; end if;
  insert into public.movimenti (utente, delta, motivo, saldo_dopo) values ((select auth.uid()), -quanto, 'puntata', s);
  return s;
end; $$;

create or replace function public.incassa(quanto integer) returns integer language plpgsql security definer set search_path = '' as $$
declare s integer; g integer;
begin
  if (select auth.uid()) is null then raise exception 'serve il login'; end if;
  select in_gioco into g from public.profili where id = (select auth.uid()) for update;
  if g is null then raise exception 'profilo mancante'; end if;
  if quanto is null or quanto < 0 or quanto > ceil(g * 2.5) then raise exception 'vincita non valida'; end if;
  update public.profili set saldo = saldo + quanto, in_gioco = 0 where id = (select auth.uid()) returning saldo into s;
  insert into public.movimenti (utente, delta, motivo, saldo_dopo) values ((select auth.uid()), quanto, case when quanto > 0 then 'vincita' else 'mano persa' end, s);
  return s;
end; $$;

create or replace function public.ricarica() returns integer language plpgsql security definer set search_path = '' as $$
declare s integer;
begin
  if (select auth.uid()) is null then raise exception 'serve il login'; end if;
  update public.profili set saldo = 1000 where id = (select auth.uid()) and saldo < 10 and in_gioco = 0 returning saldo into s;
  if s is null then raise exception 'ricarica non disponibile'; end if;
  insert into public.movimenti (utente, delta, motivo, saldo_dopo) values ((select auth.uid()), 1000, 'ricarica', s);
  return s;
end; $$;

revoke execute on function public.punta(integer), public.incassa(integer), public.ricarica() from public, anon;
grant execute on function public.punta(integer), public.incassa(integer), public.ricarica() to authenticated;
revoke execute on function public.nuovo_profilo(), public.tocca_aggiornato() from public, anon, authenticated;
