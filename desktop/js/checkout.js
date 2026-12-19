(() => {
    'use strict';

    const en = document.documentElement.lang === 'en';
    const copy = en ? {
        title: 'Pay in a new window',
        intro: 'You are using an unofficial app. Payment takes place on the ČSOB gateway. After payment or cancellation, that window will redirect you to the official QRbus portal (dpmhk.qrbus.me).',
        info: 'QRbus records successful payments in its system. Keep this tab open and come back when you finish.',
        back: 'Back', pay: 'Pay', close: 'Close',
        pending: 'Opening the payment gateway…',
        blocked: 'Allow pop-ups for this site and select Pay again. No order has been submitted.',
        failed: 'The payment gateway did not open.',
        check: 'Check the order in your QRbus account before trying again.',
        result: 'How did the payment go?',
        return: 'After paying or cancelling in the other window, return here and select the outcome.',
        note: 'This only updates the local display. Choosing Paid clears this cart. Neither choice makes or cancels a payment. The official QRbus server verifies payments independently.',
        paid: 'Paid', cancelled: 'Cancelled',
        marked: 'You marked the payment as paid. Only the official QRbus system can confirm it.'
    } : {
        title: 'Platba v novém okně',
        intro: 'Používáte neoficiální aplikaci. Zaplatíte na platební bráně ČSOB. Po zaplacení nebo zrušení platby vás brána v novém okně přesměruje na oficiální portál dpmhk.qrbus.me.',
        info: 'Úspěšnou platbu QRbus zaeviduje ve svém systému. Tuto kartu nechte otevřenou a po dokončení se sem vraťte.',
        back: 'Zpět', pay: 'Zaplatit', close: 'Zavřít',
        pending: 'Otevíráme platební bránu…',
        blocked: 'Povolte pro tuto stránku vyskakovací okna a znovu zvolte Zaplatit. Objednávku jsme zatím neodeslali.',
        failed: 'Platební bránu se nepodařilo otevřít.',
        check: 'Před dalším pokusem zkontrolujte stav objednávky v QRbusu.',
        result: 'Jak platba dopadla?',
        return: 'Po zaplacení nebo zrušení platby v druhém okně se vraťte sem a vyberte výsledek.',
        note: 'Volba pouze dokončí zobrazení v aplikaci. „Zaplaceno“ vyprázdní místní košík. Žádné z tlačítek platbu neprovede ani nezruší. Skutečný stav platby ověřuje nezávisle oficiální server QRbus.',
        paid: 'Zaplaceno', cancelled: 'Zrušeno',
        marked: 'Platbu jste označili jako zaplacenou. Skutečné přijetí platby potvrzuje pouze QRbus.'
    };

    // The local finalize route displays a check mark without verifying a transaction.
    const texts = pis.localization.getTexts();
    texts['pis.account.YourCartHasBeenPaid'] = copy.marked;
    texts['pis.account.YourTicketHasBeenPaid'] = copy.marked;

    const dialog = document.getElementById('qr-checkout');
    const title = dialog.querySelector('h2');
    const message = dialog.querySelector('#qr-message');
    const note = dialog.querySelector('#qr-note');
    const timer = dialog.querySelector('#qr-countdown');
    const primary = dialog.querySelector('.qr-primary');
    const secondary = dialog.querySelector('.qr-secondary');
    let pending = false;
    let countdown;

    function lockPayment() {
        clearTimeout(countdown);
        const deadline = performance.now() + 5000;
        primary.disabled = true;
        primary.classList.add('qr-locked');
        const icon = document.createElement('span');
        icon.className = 'glyphicons glyphicons-lock';
        icon.setAttribute('aria-hidden', 'true');
        primary.replaceChildren(icon, copy.pay);

        function tick() {
            const remaining = deadline - performance.now();
            if (remaining <= 0) {
                timer.textContent = '';
                primary.classList.remove('qr-locked');
                primary.textContent = copy.pay;
                primary.disabled = false;
                return;
            }
            const seconds = Math.ceil(remaining / 1000);
            timer.textContent = en ? `Unlocks in ${seconds}s` : `Odemkne se za ${seconds} s`;
            countdown = setTimeout(tick, Math.ceil(remaining - (seconds - 1) * 1000));
        }
        tick();
    }

    function display(heading, description, hint, action, alternative) {
        title.textContent = heading;
        message.textContent = description;
        note.textContent = hint;
        primary.textContent = action;
        primary.hidden = !action;
        secondary.textContent = alternative;
        primary.disabled = secondary.disabled = pending;
    }

    function navigate(popup, { gatewayUrl, requestFields }) {
        const url = new URL(gatewayUrl);
        if (!['https://api.platebnibrana.csob.cz', 'https://platebnibrana.csob.cz'].includes(url.origin)
            || url.username || url.password || popup.closed) throw new Error('Invalid gateway');
        if (requestFields == null) {
            popup.location.replace(url.href);
            return;
        }
        const doc = popup.document;
        const form = doc.createElement('form');
        form.method = 'post';
        form.action = url.href;
        for (const { name, value } of requestFields) {
            const field = doc.createElement('input');
            field.type = 'hidden';
            field.name = name;
            field.value = value;
            form.append(field);
        }
        doc.body.append(form);
        popup.HTMLFormElement.prototype.submit.call(form);
    }

    secondary.onclick = () => dialog.close();
    dialog.oncancel = event => {
        if (pending) event.preventDefault();
    };
    dialog.onclose = () => {
        if (dialog.open) return;
        clearTimeout(countdown);
        timer.textContent = '';
        primary.classList.remove('qr-locked');
        primary.onclick = null;
    };

    window.qrbusCheckout = (createOrder, anonymous = false) => {
        if (dialog.open) return;
        display(copy.title, copy.intro, copy.info, copy.pay, copy.back);
        primary.onclick = async () => {
            if (pending || primary.disabled || !dialog.open) return;
            // Open synchronously during the click, before the asynchronous buyTicket call.
            const popup = window.open('about:blank', '_blank', 'popup,width=560,height=800');
            if (!popup || popup.closed) {
                message.textContent = copy.blocked;
                return;
            }
            popup.opener = null;
            popup.document.title = copy.pending;
            popup.document.body.textContent = copy.pending;
            pending = true;
            display(copy.title, copy.pending, copy.info, copy.pay, copy.back);
            try {
                navigate(popup, await createOrder());
            } catch {
                if (!popup.closed) popup.close();
                pending = false;
                display(copy.title, copy.failed, copy.check, '', copy.close);
                secondary.focus();
                return;
            }
            pending = false;
            display(copy.result, copy.return, copy.note, copy.paid, copy.cancelled);
            primary.onclick = () => {
                primary.disabled = true;
                location.assign('/finalize?order=1' + (anonymous ? '&anonymous=1' : ''));
            };
            // Do not let a second Enter keypress mark a payment as paid.
            title.tabIndex = -1;
            title.focus();
        };
        dialog.showModal();
        lockPayment();
    };
})();
