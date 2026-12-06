(() => {
    'use strict';

    // The envelope contains a 16-byte salt, a 12-byte IV, and AES-GCM encrypted share URLs.
    const envelope = Uint8Array.from(atob('H6BjAei1Lg7h7j+9Ucn4qmqHuB1wIYXDw7r+sC72gcLbKZMwxD4Cp+sngBK/BWg7zDHyHGp04+AGJ/dMxGrpNcbf+8hweTBr76FJw5qD5g3rNSgakWDpNFNun+KPx8Gg99ekL8KsqpXLEeFcZ/nNEN/8SahWGJnMhYKxS4k7qEGVWmO8DYPNW5XmP0A9zQYZGlxPFfOu8+0UfBXItONznRiDedDstVdmiTGD1g4aE/fu8XexNpptfHndRgsCfhl1/nmKtIY2RYHixzrgr89AHo7uXWqwDwlDO1jAZUm1eY2z'), char => char.charCodeAt(0));
    const form = document.getElementById('photo-form');
    const password = document.getElementById('photo-password');
    const status = document.getElementById('photo-status');
    const albums = document.getElementById('photo-albums');
    const links = albums.querySelectorAll('a');
    const button = form.querySelector('button');
    let attempt = 0;

    if (!window.crypto || !window.crypto.subtle) {
        status.textContent = status.dataset.unsupported;
        return;
    }
    form.hidden = false;
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (button.disabled) return;
        const current = ++attempt;
        const bytes = new TextEncoder().encode(password.value);
        password.value = '';
        button.disabled = true;
        status.textContent = '';
        try {
            const material = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveKey']);
            const key = await crypto.subtle.deriveKey(
                {name: 'PBKDF2', hash: 'SHA-256', salt: envelope.subarray(0, 16), iterations: 600000},
                material, {name: 'AES-GCM', length: 256}, false, ['decrypt']
            );
            const plaintext = await crypto.subtle.decrypt({name: 'AES-GCM', iv: envelope.subarray(16, 28)}, key, envelope.subarray(28));
            if (current !== attempt) return;
            const urls = JSON.parse(new TextDecoder().decode(plaintext));
            links.forEach((link, index) => { link.href = urls[index]; });
            form.hidden = true;
            albums.hidden = false;
            links[0].focus();
        } catch {
            if (current === attempt) {
                status.textContent = status.dataset.error;
                password.focus();
            }
        } finally {
            bytes.fill(0);
            if (current === attempt) button.disabled = false;
        }
    });

    window.addEventListener('pagehide', () => {
        ++attempt;
        links.forEach(link => link.removeAttribute('href'));
        albums.hidden = true;
        form.hidden = false;
        button.disabled = false;
        password.value = '';
        status.textContent = '';
    });
})();
