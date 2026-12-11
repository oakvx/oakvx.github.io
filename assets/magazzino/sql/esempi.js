/* Modalità avanzata: le query di esempio. Ognuna gira sul database vero (lo controlla il test). */
export const ESEMPI = [
    { id: 'filtro', it: 'Le carte francesi', en: 'French cards', sql: "SELECT * FROM games WHERE category = 'cards' ORDER BY name;" },
    { id: 'join', it: 'Dove sta ogni gioco', en: 'Where each game sits', sql: "SELECT g.name, i.crate_code, l.aisle, l.bay, l.slot\nFROM games g\nJOIN inventory i ON i.game_id = g.id\nJOIN locations l ON l.code = i.crate_code\nORDER BY l.aisle, l.bay, l.slot;" },
    { id: 'gruppi', it: 'Quanti giochi per categoria', en: 'Games per category', sql: "SELECT c.name, count(g.id) AS games\nFROM categories c\nLEFT JOIN games g ON g.category = c.id\nGROUP BY c.id\nORDER BY games DESC;" },
    { id: 'sotto', it: 'Più giocatori della media', en: 'More players than average', sql: "SELECT id, name, players_max\nFROM games\nWHERE players_max > (SELECT avg(players_max) FROM games)\nORDER BY players_max DESC;" },
    { id: 'cte', it: 'Le mie partite', en: 'My games', sql: "WITH mie AS (\n  SELECT game_id, played, won FROM player_stats WHERE played > 0\n)\nSELECT g.id, g.name, coalesce(m.played, 0) AS played, coalesce(m.won, 0) AS won\nFROM games g LEFT JOIN mie m ON m.game_id = g.id\nWHERE g.status = 'available'\nORDER BY played DESC, g.name;" },
    { id: 'ricorsiva', it: 'I posti vuoti della corsia A', en: 'Empty slots in aisle A', sql: "WITH RECURSIVE n(x) AS (\n  SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 12\n)\nSELECT printf('A-%02d', x) AS code,\n       g.name AS crate\nFROM n LEFT JOIN games g ON g.code = printf('A-%02d', x);" }
];
