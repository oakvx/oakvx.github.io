// Il pass usa gli stili del prototipo in un documento isolato, caricato solo su richiesta.
(() => {
    const button = document.querySelector('[data-tessera]');
    if (!button || !window.HTMLDialogElement) return;
    const url = new URL('index.html', document.currentScript.src);
    const en = document.documentElement.lang === 'en';
    const dialog = document.createElement('dialog');
    dialog.className = 'mg-tessera';
    dialog.setAttribute('aria-label', button.textContent);
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '×';
    close.setAttribute('aria-label', en ? 'Close member card' : 'Chiudi tessera');
    close.onclick = () => dialog.close();
    dialog.append(close);
    document.body.append(dialog);
    button.hidden = false;
    let profileId;
    button.onclick = () => {
        profileId = window.OAKVX?.conto?.profilo?.()?.id;
        const frame = document.createElement('iframe');
        frame.title = button.textContent;
        frame.src = url.href;
        dialog.append(frame);
        dialog.showModal();
    };
    dialog.onclose = () => dialog.querySelector('iframe')?.remove();
    // Una tessera aperta non deve passare da un profilo all'altro.
    window.addEventListener('oakvx:conto', (event) => {
        if (dialog.open && event.detail?.id !== profileId) dialog.close();
    });
})();
