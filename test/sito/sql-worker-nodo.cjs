// Fa girare assets/magazzino/sql/worker.js in un worker_thread di Node, con self, importScripts e postMessage finti.
const { parentPort, workerData } = require('node:worker_threads');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { createRequire } = require('node:module');

const file = workerData.file;
globalThis.self = globalThis;
globalThis.require = createRequire(file);
globalThis.__dirname = path.dirname(file);
globalThis.__filename = file;
globalThis.location = { href: pathToFileURL(file).href };
globalThis.importScripts = (...p) => p.forEach(f => {
    const pieno = path.resolve(path.dirname(file), f);
    vm.runInThisContext(fs.readFileSync(pieno, 'utf8'), { filename: pieno });
});
globalThis.postMessage = m => parentPort.postMessage(m);
vm.runInThisContext(fs.readFileSync(file, 'utf8'), { filename: file });
parentPort.on('message', data => globalThis.onmessage({ data }));
