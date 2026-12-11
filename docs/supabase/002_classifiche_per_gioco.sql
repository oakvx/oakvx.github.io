-- Applicato l'11-12-2026 al progetto oakvx-magazzino (migrazioni "classifiche_per_gioco" e "classifiche_per_gioco_correzione").
-- Classifiche per gioco: partite giocate, vinte e tempo migliore. Solo additiva: profili, movimenti,
-- amicizie e le funzioni dei gettoni non cambiano.
-- Limite: senza la logica dei giochi sul server un punteggio si può falsificare chiamando registra_partita
-- a mano. Le regole qui sotto lo rendono noioso, non impossibile: va bene per gettoni che non valgono niente.
create table public.punteggi (
  utente uuid not null references public.profili(id) on delete cascade,
  gioco text not null check (gioco in ('blackjack', 'briscola', 'scopa', 'scala-40', 'solitario', 'campo-minato', 'sudoku', 'roulette', 'texas')),
  livello text not null default '' check (char_length(livello) <= 16 and livello ~ '^[a-z-]*$'),
  giocate integer not null default 0 check (giocate >= 0),
  vinte integer not null default 0 check (vinte >= 0 and vinte <= giocate),
  miglior_tempo integer check (miglior_tempo is null or miglior_tempo > 0),
  ultima timestamptz not null default now(),
  primary key (utente, gioco, livello)
);
create index punteggi_vinte_idx on public.punteggi (gioco, vinte desc);
create index punteggi_tempi_idx on public.punteggi (gioco, livello, miglior_tempo) where miglior_tempo is not null;
alter table public.punteggi enable row level security;
create policy "punteggi leggibili da tutti" on public.punteggi for select to anon, authenticated using (true);
revoke insert, update, delete on public.punteggi from anon, authenticated;

-- L'unica porta d'ingresso. Al massimo una partita ogni 5 secondi per gioco; tempi sotto il minimo plausibile scartati.
create or replace function public.registra_partita(gioco text, livello text, vinta boolean, tempo integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  io uuid := (select auth.uid());
  minimo integer := case gioco when 'sudoku' then 30 when 'campo-minato' then 1 else null end;
  t integer := case when vinta and minimo is not null and tempo >= minimo then tempo else null end;
  l text := coalesce(livello, '');
begin
  if io is null then raise exception 'serve il login'; end if;
  if exists (select 1 from public.punteggi p where p.utente = io and p.gioco = registra_partita.gioco
             and p.livello = l and p.ultima > now() - interval '5 seconds') then
    raise exception 'troppo presto';
  end if;
  insert into public.punteggi as p (utente, gioco, livello, giocate, vinte, miglior_tempo, ultima)
    values (io, registra_partita.gioco, l, 1, case when vinta then 1 else 0 end, t, now())
  on conflict on constraint punteggi_pkey do update set
    giocate = p.giocate + 1,
    vinte = p.vinte + case when vinta then 1 else 0 end,
    miglior_tempo = case when t is null then p.miglior_tempo else least(coalesce(p.miglior_tempo, t), t) end,
    ultima = now();
end; $$;
revoke execute on function public.registra_partita(text, text, boolean, integer) from public, anon;
grant execute on function public.registra_partita(text, text, boolean, integer) to authenticated;

-- Viste per la classifica (con i diritti di chi legge: valgono le regole di punteggi e profili).
create view public.classifica_vittorie with (security_invoker = true) as
  select p.gioco, pr.nome, pr.avatar, sum(p.giocate)::integer as giocate, sum(p.vinte)::integer as vinte, min(p.miglior_tempo) as miglior_tempo
  from public.punteggi p join public.profili pr on pr.id = p.utente
  group by p.gioco, pr.id, pr.nome, pr.avatar
  order by vinte desc, giocate asc;
create view public.classifica_tempi with (security_invoker = true) as
  select p.gioco, p.livello, pr.nome, pr.avatar, p.giocate, p.vinte, p.miglior_tempo
  from public.punteggi p join public.profili pr on pr.id = p.utente
  where p.miglior_tempo is not null
  order by p.miglior_tempo asc;
grant select on public.classifica_vittorie, public.classifica_tempi to anon, authenticated;
