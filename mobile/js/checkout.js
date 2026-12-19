(() => {
    'use strict';

    const dialog = document.getElementById('qr-checkout');
    const title = dialog.querySelector('#qr-title');
    const message = dialog.querySelector('#qr-message');
    const note = dialog.querySelector('#qr-note');
    const timer = dialog.querySelector('#qr-countdown');
    const primary = dialog.querySelector('.qr-primary');
    const secondary = dialog.querySelector('.qr-secondary');
    const marker = 'qrbus.mobile.paymentMarked';
    const intro = 'Platba v novém okně';
    const hint = 'Úspěšnou platbu QRbus zaeviduje. Tuto kartu nechte otevřenou a po dokončení se sem vraťte.';
    const explanation = 'Vaše volba mění pouze zobrazení v aplikaci. Platbu neprovede ani nezruší. Skutečný stav ověřuje nezávisle server QRbus.';
    let countdown;

    function display(stage, heading, body, info, action, alternative) {
        dialog.dataset.stage = stage;
        title.textContent = heading;
        message.textContent = body;
        note.textContent = info;
        primary.textContent = action;
        secondary.textContent = alternative;
        secondary.hidden = !alternative;
        primary.disabled = secondary.disabled = stage === 'pending';
        dialog.scrollTop = 0;
        if (!dialog.open) dialog.showModal();
        title.focus();
    }

    function lockPayment() {
        const deadline = performance.now() + 5000;
        primary.disabled = true;
        primary.classList.add('qr-locked');
        function tick() {
            const remaining = deadline - performance.now();
            if (remaining <= 0) {
                timer.textContent = '';
                primary.classList.remove('qr-locked');
                primary.disabled = false;
                return;
            }
            const seconds = Math.ceil(remaining / 1000);
            timer.textContent = 'Odemkne se za ' + seconds + ' s';
            countdown = setTimeout(tick, Math.ceil(remaining - (seconds - 1) * 1000));
        }
        tick();
    }

    function showMarked() {
        display('marked', 'Označeno jako zaplacené',
            'Přijetí platby zkontrolujte v QRbusu v přehledu karet a jízdenek.',
            explanation, 'Karty a jízdenky', 'Zavřít');
        primary.onclick = () => location.replace('/my-cards-and-tickets/');
    }

    function markPaid() {
        // Only a local visual acknowledgement. Never submit the user's answer to QRbus.
        try {
            sessionStorage.setItem(marker, '1');
            location.assign('/finalize?order=1');
        } catch {
            showMarked();
        }
    }

    secondary.onclick = () => dialog.close();
    dialog.oncancel = event => {
        if (dialog.dataset.stage === 'pending') event.preventDefault();
    };
    dialog.onclose = () => {
        if (dialog.open) return;
        clearTimeout(countdown);
        timer.textContent = '';
        primary.classList.remove('qr-locked');
        primary.onclick = null;
    };

    // Both sale components call this after validation, before buyPublicCardsTicket.
    // Credit payments and card verification keep their original handlers.
    window.qrbusCheckout = (createOrder, ...args) => {
        if (dialog.open) return;
        display('intro', intro,
            'Používáte neoficiální aplikaci. Zaplatíte na bráně ČSOB. Po zaplacení nebo zrušení platby vás brána v novém okně přesměruje na oficiální portál QRbus.',
            hint, 'Zaplatit', 'Zpět');
        lockPayment();
        primary.onclick = async () => {
            if (primary.disabled || dialog.dataset.stage !== 'intro' || !dialog.open) return;
            // Opening synchronously keeps the click gesture on mobile browsers.
            const popup = window.open('about:blank', '_blank');
            if (!popup || popup.closed) {
                message.textContent = 'Povolte vyskakovací okna a znovu zvolte Zaplatit. Objednávku jsme zatím neodeslali.';
                return;
            }
            display('pending', intro, 'Otevíráme platební bránu…', hint, 'Zaplatit', 'Zpět');
            try {
                popup.opener = null;
                popup.document.body.textContent = message.textContent;
                const payment = await createOrder(...args);
                const url = new URL(payment.gatewayUrl);
                if (popup.closed || url.username || url.password ||
                    !['https://api.platebnibrana.csob.cz', 'https://platebnibrana.csob.cz'].includes(url.origin)) {
                    throw new Error('Invalid gateway');
                }
                // DPmHK uses the signed GET URL. Preserve the signature and original query.
                popup.location.replace(url.href);
            } catch {
                if (!popup.closed) popup.close();
                display('failed', intro, 'Platební bránu se nepodařilo otevřít.',
                    'Před dalším pokusem zkontrolujte stav objednávky v QRbusu.', 'Zavřít', '');
                primary.onclick = () => dialog.close();
                return;
            }
            display('result', 'Jak platba dopadla?',
                'Po zaplacení nebo zrušení platby v druhém okně se vraťte sem a vyberte výsledek.',
                explanation, 'Zaplaceno', 'Zrušeno');
            primary.onclick = markPaid;
        };
    };

    if (location.pathname === '/finalize' && location.search === '?order=1') {
        try {
            if (sessionStorage.getItem(marker) === '1') {
                sessionStorage.removeItem(marker);
                showMarked();
            }
        } catch {
            // No local acknowledgement without a choice made in this tab.
        }
    }
})();
