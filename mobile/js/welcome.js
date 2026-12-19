(() => {
    'use strict';
    const dialog = document.getElementById('qr-welcome');
    const cookie = 'qrbus_notice_seen=1';
    if (document.cookie.split(';').some(value => value.trim() === cookie)) return;

    if (document.documentElement.lang === 'en') {
        dialog.querySelectorAll('[data-en]').forEach(element => {
            element.textContent = element.dataset.en;
        });
    }

    dialog.addEventListener('cancel', event => event.preventDefault());
    dialog.querySelector('button').addEventListener('click', () => {
        const secure = location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = cookie + '; Path=/; Max-Age=31536000; SameSite=Lax' + secure;
        dialog.close();
    });
    dialog.showModal();
})();
