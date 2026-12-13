'use strict';
// Embedded by the Warehouse. No additional Discord or account requests.
const host = window.parent;
const en = host.document.documentElement.lang === 'en';
const profile = host.OAKVX?.conto?.profilo?.();
const calm = host.document.documentElement.classList.contains('calm');
if (calm) document.documentElement.classList.add('calm');
const translations = {
    'Gira tessera': 'Flip card',
    'Vedi fronte': 'Show front',
    Riflessi: 'Gloss',
    'La mia tessera': 'My card',
    'Nome sul pass': 'Display name',
    Personaggio: 'Character',
    'Gioco preferito': 'Favourite game',
    Simbolo: 'Symbol',
    'Il tuo motto': 'Your motto',
    'Colore della tessera': 'Card colour',
    'Salva tessera': 'Save card',
    'La tessera resta su questo browser.': 'Your card stays in this browser.',
    'Gira il pass per trovare i miei link.': 'Flip my card for links.',
    Ospite: 'Guest',
    'Di solito vinco.': 'I usually win.',
    'Una partita e via.': 'Just one game.',
    'Modifiche da salvare': 'Unsaved changes',
    'Scegli un nome per la tessera.': 'Choose a display name.',
    'Tessera salvata su questo browser.': 'Card saved in this browser.',
    'Questo browser non permette il salvataggio.': 'This browser cannot save your card.',
    'Campo minato': 'Minesweeper',
    Solitario: 'Solitaire',
    COGNOME: 'SURNAME',
    NOME: 'NAME',
    SEDE: 'BASE',
    RUOLO: 'ROLE',
    ACCESSO: 'ACCESS',
    GIOCO: 'GAME',
    'SALA GIOCHI': 'ARCADE',
    'In caso di ritrovamento, lasciatemi stare.': 'If found, leave me alone.',
    Blu: 'Blue',
    Verde: 'Green',
    Rosa: 'Pink',
    Arancio: 'Orange',
    Viola: 'Purple',
    Grafite: 'Graphite',
    Alieno: 'Alien',
    Cavaliere: 'Knight',
    Operaio: 'Worker',
};
const t = (text) => (en ? (translations[text] ?? text) : text);
if (en) {
    document.documentElement.lang = 'en';
    document.querySelectorAll('option').forEach((o) => (o.value = o.textContent));
    for (const el of document.querySelectorAll('button,label,legend,option,output,span,p')) {
        for (const node of el.childNodes)
            if (node.nodeType === Node.TEXT_NODE) node.textContent = t(node.textContent.trim());
    }
}

for (const g of document.querySelectorAll('.waves')) {
    for (let n = 0; n < 3; n++)
        for (let i = -12; i < 75; i++) {
            const path = document.createElementNS(g.namespaceURI, 'path');
            let d = '';
            for (let x = 0; x <= 960; x += 6)
                d +=
                    (x ? 'L' : 'M') +
                    x +
                    ' ' +
                    Math.round(
                        i * 10 +
                            66 * Math.sin(x / 143 + i * 0.055 + n * 2) +
                            28 * Math.cos(x / 73 - i * 0.13 + n),
                    );
            path.setAttribute('d', d);
            path.setAttribute('fill', 'none');
            path.setAttribute('stroke', ['#417ab741', '#d858853d', '#9f922c44'][n]);
            path.setAttribute('stroke-width', 1.25);
            g.append(path);
        }
}
const badge = document.querySelector('#badge'),
    turn = document.querySelector('#turn'),
    light = document.querySelector('#light'),
    motion = matchMedia('(prefers-reduced-motion: reduce)');
let down,
    bright = true,
    frame = 0,
    last = 0;
const rest = [0, 0, 0, 0, -2],
    state = rest.slice(),
    target = rest.slice(),
    speed = rest.map(() => 0);
function step(now) {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
    last = now;
    let running = false;
    for (let i = 0; i < state.length; i++) {
        const delta = target[i] - state[i];
        speed[i] += (delta * (down ? 480 : 160) - speed[i] * (down ? 36 : 16)) * dt;
        state[i] += speed[i] * dt;
        if (Math.abs(speed[i]) + Math.abs(delta) > 0.015) running = true;
        else {
            state[i] = target[i];
            speed[i] = 0;
        }
        badge.style.setProperty(['--dx', '--dy', '--x', '--y', '--z'][i], state[i] + (i < 2 ? 'px' : 'deg'));
    }
    frame = running ? requestAnimationFrame(step) : 0;
}
function move(...values) {
    target.splice(0, 5, ...values);
    if (!frame) {
        last = 0;
        frame = requestAnimationFrame(step);
    }
}
function shine(x, y) {
    badge.style.setProperty('--u', x * 100 + '%');
    badge.style.setProperty('--v', y * 100 + '%');
    badge.style.setProperty('--h', x * 330 + y * 125 + 'deg');
}
function reset() {
    down = null;
    shine(0.07, 0.04);
    move(...rest);
}
function reverse() {
    const back = badge.classList.toggle('flipped');
    document.querySelector('.back').inert = !back;
    document.querySelector('article').inert = back;
    turn.querySelector('span').textContent = back ? t('Vedi fronte') : t('Gira tessera');
    reset();
}
turn.onclick = reverse;
badge.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('a')) return;
    down = { x: e.clientX, y: e.clientY, moved: false };
    badge.setPointerCapture(e.pointerId);
};
badge.onpointermove = (e) => {
    if (!e.isPrimary || (!down && e.pointerType != 'mouse')) return;
    const r = badge.parentElement.getBoundingClientRect(),
        c = (v) => Math.min(1, Math.max(0, v));
    const x = c((e.clientX - r.left) / r.width),
        y = c((e.clientY - r.top) / r.height);
    let dx = 0,
        dy = 0;
    if (down) {
        dx = e.clientX - down.x;
        dy = e.clientY - down.y;
        if (Math.hypot(dx, dy) > 6) down.moved = true;
    }
    if (motion.matches || calm) return;
    shine(x, y);
    const range = r.width * 0.043;
    const shift = range * Math.tanh(dx / range);
    move(
        shift,
        range * 0.5 * Math.tanh(dy / range),
        (0.5 - y) * 19,
        (x - 0.5) * 25,
        down ? (-shift / range) * 8 : (x - 0.5) * 5,
    );
};
badge.onpointerup = (e) => {
    if (!e.isPrimary || !down) return;
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) reverse();
    else reset();
};
badge.onpointercancel = reset;
badge.onpointerleave = () => {
    if (!down) reset();
};
window.addEventListener('blur', reset);
motion.addEventListener('change', reset);
const photos = document.querySelectorAll('svg image');
const A = window.OAKVX.avatar;
const portraits = Object.fromEntries(
    A.PERSONAGGI.map((name, personaggio) => [name, A.anteprima({ personaggio })]),
);
const $ = (q) => document.querySelector(q),
    mine = $('#mine'),
    staff = $('#staff'),
    form = $('#editor'),
    msg = $('#message');
const key = 'oakvx.member.v3' + (profile?.id ? '.' + profile.id : '');
let personal = true,
    staffPhoto = photos[0].getAttribute('href');
staff.querySelector('img').src = staffPhoto;
const colors = [
    ['Blu', '#163f88', '#aedcff'],
    ['Verde', '#126056', '#a9f1d7'],
    ['Rosa', '#96355f', '#ffc6de'],
    ['Arancio', '#9c4215', '#ffcf85'],
    ['Viola', '#5b3995', '#d8c1ff'],
    ['Grafite', '#303e51', '#becbd8'],
];
let prefs = {
    nick: profile?.nome?.slice(0, 16) || t('Ospite'),
    game: 'Briscola',
    sign: '♥',
    saying: t('Di solito vinco.'),
    avatar: profile ? A.nome(profile.avatar) : 'robot',
    color: 1,
    serial: String(1000 + Math.floor(Math.random() * 9000)),
};
try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (
        saved &&
        Object.hasOwn(portraits, saved.avatar) &&
        Number.isInteger(saved.color) &&
        colors[saved.color] &&
        /^\d{4}$/.test(saved.serial) &&
        typeof saved.nick === 'string' &&
        typeof saved.saying === 'string' &&
        ['game', 'sign'].every((k) => Array.from(form.elements[k].options).some((o) => o.value === saved[k]))
    )
        prefs = saved;
} catch {}
for (const k of ['nick', 'game', 'sign', 'saying']) form.elements[k].value = prefs[k];
const front = $('article'),
    back = $('.back');
const items = [...document.querySelectorAll('[data-card]')].map((el) => ({
    el,
    field: el.dataset.card,
    original: t(el.textContent.trim()),
}));
const header = $('article text[y="88"]');
const links = $('.links');
const stamp = document.createElementNS('http://www.w3.org/2000/svg', 'text');
stamp.setAttribute('x', 55);
stamp.setAttribute('y', 355);
stamp.setAttribute('font-size', 46);
back.querySelector('svg').append(stamp);
function showPhoto(url) {
    photos.forEach((photo) => photo.setAttribute('href', url));
}
function draw() {
    const name = prefs.nick.trim() || t('Ospite'),
        motto = prefs.saying.trim() || t('Una partita e via.');
    const [, ink, tone] = colors[prefs.color];
    const values = {
        role: prefs.sign + ' CLUB',
        number: 'MGZ-' + prefs.serial,
        signature: name,
        labelName: 'ALIAS',
        labelGame: t('GIOCO'),
        labelClub: 'CLUB',
        labelMotto: 'MOTTO',
        alias: name,
        game: t(prefs.game),
        club: 'MAGAZZINO',
        motto,
        access: t('SALA GIOCHI'),
        fullname: name,
        note: motto,
        footer: 'OAKVX.GITHUB.IO / MAGAZZINO  •  ' + prefs.serial,
    };
    badge.classList.toggle('personal', personal);
    badge.style.setProperty('--tone', tone);
    badge.style.setProperty('--ink', ink);
    header.style.fill = personal ? ink : '';
    for (const { el, original, field } of items) {
        el.textContent = personal ? (values[field] ?? original) : original;
        el.removeAttribute('textLength');
        const limit = { alias: 205, game: 205, motto: 358, signature: 222, fullname: 810, note: 720 }[field];
        if (personal && limit && el.getComputedTextLength() > limit) {
            el.setAttribute('textLength', limit);
            el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
        }
    }
    links.hidden = personal;
    stamp.textContent = personal ? prefs.sign + '   ' + t(prefs.game) : '';
    stamp.setAttribute('fill', ink);
    document.querySelectorAll('.seal').forEach((e) => (e.textContent = personal ? prefs.sign : 'oakvx'));
    mine.querySelector('img').src = portraits[prefs.avatar];
    showPhoto(personal ? portraits[prefs.avatar] : staffPhoto);
    for (const button of form.querySelectorAll('[data-field]'))
        button.setAttribute('aria-pressed', String(prefs[button.dataset.field]) === button.value);
}
function choose(field, value, label) {
    const b = document.createElement('button');
    b.type = 'button';
    label = t(label);
    b.title = label;
    b.setAttribute('aria-label', label);
    b.dataset.field = field;
    b.value = value;
    b.onclick = () => {
        prefs[field] = value;
        changed();
    };
    if (field === 'avatar') {
        const img = new Image();
        img.src = portraits[value];
        img.alt = '';
        b.append(img);
        $('#faces').append(b);
    } else {
        b.style.background = 'linear-gradient(135deg,' + colors[value][2] + ',' + colors[value][1] + ')';
        $('#inks').append(b);
    }
}
Object.keys(portraits)
    .sort()
    .forEach((v, i) =>
        choose(
            'avatar',
            v,
            { alien: 'Alieno', robot: 'Robot', knight: 'Cavaliere', worker: 'Operaio', zombie: 'Zombie' }[
                v
            ] || t('Personaggio') + ' ' + (i + 1),
        ),
    );
colors.forEach(([label], i) => choose('color', i, label));
function switchTo(isMember) {
    if (badge.classList.contains('flipped')) reverse();
    personal = isMember;
    form.hidden = !personal;
    $('#profile').hidden = personal;
    mine.setAttribute('aria-pressed', personal);
    staff.setAttribute('aria-pressed', !personal);
    draw();
}
function changed() {
    msg.textContent = t('Modifiche da salvare');
    draw();
}
form.oninput = (e) => {
    if (e.target.name) {
        prefs[e.target.name] = e.target.value;
        changed();
    }
};
form.onsubmit = (e) => {
    e.preventDefault();
    if (!prefs.nick.trim()) {
        msg.textContent = t('Scegli un nome per la tessera.');
        form.elements.nick.focus();
        return;
    }
    try {
        localStorage.setItem(key, JSON.stringify(prefs));
        msg.textContent = t('Tessera salvata su questo browser.');
    } catch {
        msg.textContent = t('Questo browser non permette il salvataggio.');
    }
};
mine.onclick = () => switchTo(true);
staff.onclick = () => switchTo(false);
switchTo(true);
document.fonts.ready.then(draw);
light.onclick = () => {
    bright = !bright;
    document.querySelectorAll('article').forEach((a) => a.classList.toggle('matte', !bright));
    light.setAttribute('aria-pressed', bright);
};
light.setAttribute('aria-pressed', true);
const discord = host.document.querySelector('[data-discord-avatar]');
if (discord) {
    const update = () => {
        staffPhoto = discord.src;
        staff.querySelector('img').src = staffPhoto;
        if (!personal) showPhoto(staffPhoto);
    };
    const observer = new MutationObserver(update);
    observer.observe(discord, { attributes: true, attributeFilter: ['src'] });
    window.addEventListener('pagehide', () => observer.disconnect(), { once: true });
    update();
}
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) window.frameElement?.closest('dialog')?.close();
});
