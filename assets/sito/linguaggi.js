/* Quello che si chiede a GitHub: di cosa è fatto un progetto ([data-repo]), quante stelle ha ([data-stelle]).
   Le risposte valgono un'ora, con la stessa copia che usa il Magazzino (oakvx-api-… in nero.js).
   Se GitHub non risponde le stelle restano quelle scritte nella pagina e la barra non compare. */
import { fa } from './profili.js';

/* i colori di GitHub (github-linguist/linguist, languages.yml) */
const COLORI = {
    Python: '#3572A5', JavaScript: '#F1E05A', TypeScript: '#3178C6', HTML: '#E34C26', CSS: '#663399', PHP: '#4F5D95', C: '#555555', 'C++': '#F34B7D',
    Rust: '#DEA584', Shell: '#89E051', PowerShell: '#012456', PLpgSQL: '#336790', CMake: '#DA3434', Makefile: '#427819', Dockerfile: '#384D54',
    Batchfile: '#C1F12E', 'Inno Setup': '#264B99', SCSS: '#C6538C', Java: '#B07219', Hack: '#878787'
};

/** { linguaggio: byte } → i primi cinque, dal più usato: [{ nome, quota, scritta, colore }] */
export function quote(byte, lingua = 'it') {
    const tutti = Object.values(byte).reduce((a, b) => a + b, 0);
    if (!tutti) return [];
    return Object.entries(byte).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([nome, n]) => {
        const quota = n / tutti, cifre = quota < 0.1 ? 1 : 0;
        return { nome, quota, scritta: `${(quota * 100).toLocaleString(lingua === 'en' ? 'en-GB' : 'it-IT', { minimumFractionDigits: cifre, maximumFractionDigits: cifre })}%`, colore: COLORI[nome] || '#F3F0E8' };
    });
}

async function chiedi(percorso, chiave, riduci = d => d) {
    const k = 'oakvx-api-' + chiave;
    try { const c = JSON.parse(localStorage.getItem(k) || 'null'); if (c && Date.now() - c.quando < 36e5) return c.dati; } catch {}
    const r = await fetch('https://api.github.com/' + percorso, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(r.status);
    const dati = riduci(await r.json());
    try { localStorage.setItem(k, JSON.stringify({ quando: Date.now(), dati })); } catch {}
    return dati;
}

export function avviaGithub(radice, { dice, lingua }) {
    for (const box of radice.querySelectorAll('[data-repo]')) {
        const repo = box.dataset.repo, id = repo.replace(/\//g, '_');
        chiedi(`repos/${repo}/languages`, 'lingue-' + id).then(byte => {
            const voci = quote(byte, lingua);
            if (!voci.length) return;
            box.querySelector('[data-repo-barra]').replaceChildren(...voci.map(v => { const i = document.createElement('i'); i.style.cssText = `flex-grow:${v.quota};background:${v.colore}`; return i; }));
            box.querySelector('[data-repo-lingue]').replaceChildren(...voci.map(v => {
                const li = document.createElement('li'), i = document.createElement('i');
                i.style.background = v.colore; li.append(i, `${v.nome} ${v.scritta}`);
                return li;
            }));
            box.hidden = false;
        }).catch(() => {});
        chiedi(`repos/${repo}`, 'repo-' + id, r => ({ stargazers_count: r.stargazers_count, pushed_at: r.pushed_at })).then(r => {
            const [quando, n] = fa(r.pushed_at);
            box.querySelector('[data-repo-info]').textContent = `★ ${r.stargazers_count}, ${dice('repo.push', { quando: dice('fa.' + quando, { n }) })}`;
        }).catch(() => {});
    }
    const stelle = [...radice.querySelectorAll('[data-stelle]')];
    for (const utente of new Set(stelle.map(s => s.dataset.stelle.split('/')[0]))) {
        chiedi(`users/${utente}/repos?per_page=100`, 'stelle-' + utente, l => Object.fromEntries(l.map(r => [r.full_name.toLowerCase(), r.stargazers_count]))).then(quante => {
            for (const s of stelle) {
                const n = quante[s.dataset.stelle.toLowerCase()];
                if (n !== undefined) s.textContent = n ? `, ★ ${n}` : '';
            }
        }).catch(() => {});
    }
}
