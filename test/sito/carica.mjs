// Carica uno script classico del sito in un contesto vm con un `window` finto.
// Restituisce window.OAKVX (o l'intero window con { tutto: true }).
// Con un elenco di percorsi li esegue in ordine nello stesso contesto.
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export async function carica(percorso, finestra = {}, { tutto = false } = {}) {
    // le API che il browser dà per scontate
    finestra.URL ??= URL;
    finestra.window = finestra;
    const contesto = vm.createContext(finestra);
    for (const p of [].concat(percorso)) {
        const codice = await fs.readFile(path.join(ROOT, p), 'utf8');
        vm.runInContext(codice, contesto, { filename: p });
    }
    return tutto ? finestra : finestra.OAKVX;
}
