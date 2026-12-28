/* Crediti: titoli di coda in cima (altre.css li fa scorrere), poi solo cose da leggere. */
import { piccola } from './piccola.js';

export const monta = (radice, sito) => { const { scena, fotogramma } = piccola(radice, sito); return { scena, fotogramma }; };
