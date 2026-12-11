# Supabase del Magazzino

Progetto `oakvx-magazzino` (ref `zxqmjliflfwvddaburfw`, eu-central-1). Lo usa `assets/magazzino/conto.js`
con la chiave pubblicabile; la sicurezza sta tutta nelle regole qui sotto.

- `profili`: nome, avatar (jsonb), saldo, in_gioco. Leggibili da tutti (classifica); ognuno aggiorna solo nome e avatar del suo.
- `movimenti`: registro dei gettoni, ognuno vede i suoi; nessuno scrive dal browser.
- Trigger su `auth.users`: alla registrazione nasce il profilo con 1000 gettoni.
- Funzioni (le uniche che muovono i gettoni): `punta(n)`, `incassa(n)` (al massimo 2,5 × quanto era in gioco), `ricarica()` (solo sotto 10 e senza mani aperte).

Lo schema applicato è in `001_profili_e_gettoni.sql`.

## Da impostare nella dashboard di Supabase
- Authentication → URL Configuration: Site URL `https://oakvx.github.io`, Redirect URLs `https://oakvx.github.io/**`.
- Authentication → Providers → Discord: Client ID e Secret di un'app su discord.com/developers (redirect: `https://zxqmjliflfwvddaburfw.supabase.co/auth/v1/callback`).

## Classifiche per gioco (`002_classifiche_per_gioco.sql`, applicata l'11-12-2026)
- `punteggi`: per utente, gioco e livello: giocate, vinte, tempo migliore. Leggibile da tutti, nessuna scrittura dal browser.
- `registra_partita(gioco, livello, vinta, tempo)`: unica funzione che scrive; una partita ogni 5 s per gioco, tempi minimi (sudoku 30 s, campo minato 1 s).
- Viste `classifica_vittorie` e `classifica_tempi` per la sezione Classifica.
- Un punteggio si può falsificare chiamando la funzione a mano: accettato, i gettoni restano finti.
