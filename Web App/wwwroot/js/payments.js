(() => {
    const form = document.querySelector('[data-payment-form]');
    if (!form) return;

    const invoiceSelect = form.querySelector('[data-payment-invoice]');
    const rowsWrap = form.querySelector('[data-payment-splits]');
    const template = form.querySelector('[data-split-template]');
    const addButton = form.querySelector('[data-split-add]');
    const statusEl = form.querySelector('[data-split-status]');
    const allocatedEl = form.querySelector('[data-split-allocated]');
    const outstandingEl = form.querySelector('[data-split-outstanding]');
    const meter = form.querySelector('[data-complete-meter]');
    const meterValue = form.querySelector('[data-complete-value]');

    let invoiceData = {};
    try {
        invoiceData = JSON.parse(document.getElementById('paymentInvoiceData')?.textContent || '{}') || {};
    } catch {
        invoiceData = {};
    }

    const symbol = () => form.dataset.currencySymbol || 'Rs';
    const money = value => `${symbol()} ${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const rows = () => Array.from(rowsWrap.querySelectorAll('[data-split-row]'));
    const amountOf = row => parseFloat(row.querySelector('[data-split-amount]')?.value || '0') || 0;
    const set = (selector, text) => { const el = form.querySelector(selector); if (el) el.textContent = text; };
    const selectedInvoice = () => {
        const id = invoiceSelect?.value;
        if (!id) return null;
        return invoiceData[id] || { outstanding: Number(form.dataset.invoiceOutstanding) || 0, total: 0 };
    };

    const reindex = () => {
        rows().forEach((row, index) => {
            row.querySelector('[data-split-method]').name = `Splits[${index}].Method`;
            row.querySelector('[data-split-amount]').name = `Splits[${index}].Amount`;
            row.querySelector('[data-split-reference]').name = `Splits[${index}].ReferenceNumber`;
        });
        form.classList.toggle('payment-single-split', rows().length <= 1);
    };

    const refresh = () => {
        const invoice = selectedInvoice();
        const outstanding = invoice ? Number(invoice.outstanding) || 0 : 0;
        const received = Math.round(rows().reduce((sum, row) => sum + amountOf(row), 0) * 100) / 100;
        const symbolText = symbol();

        rows().forEach(row => {
            const span = row.querySelector('[data-split-symbol]');
            if (span) span.textContent = symbolText;
        });

        if (outstandingEl) outstandingEl.textContent = money(outstanding);
        if (allocatedEl) allocatedEl.textContent = money(received);

        const methods = rows()
            .filter(row => amountOf(row) > 0)
            .map(row => row.querySelector('[data-split-method]')?.selectedOptions[0]?.textContent?.trim() || '')
            .filter(Boolean);

        set('[data-summary-invoice]', invoice?.invoiceNumber || 'Choose an invoice');
        set('[data-summary-customer]', invoice?.customerName || 'Invoice details will appear here.');
        set('[data-summary-methods]', methods.length ? methods.join(' + ') : '—');
        set('[data-summary-total]', money(invoice ? invoice.total : 0));
        set('[data-summary-outstanding]', money(outstanding));
        set('[data-summary-received]', money(received));
        set('[data-summary-balance]', money(Math.max(0, outstanding - received)));

        const dateInput = form.querySelector('[name="PaymentDate"]');
        if (dateInput?.value) {
            const date = new Date(`${dateInput.value}T00:00:00`);
            if (!Number.isNaN(date.getTime())) set('[data-summary-date]', date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }));
        }

        const hasInvoice = !!invoiceSelect?.value;
        const fullyAllocated = hasInvoice && received > 0 && Math.abs(received - outstanding) < 0.005;

        if (statusEl) {
            statusEl.classList.toggle('is-complete', fullyAllocated);
            statusEl.classList.toggle('is-pending', !fullyAllocated);
            statusEl.textContent = !hasInvoice
                ? 'Choose an invoice to load its outstanding balance.'
                : fullyAllocated
                    ? 'Full balance allocated — ready to record.'
                    : received === 0
                        ? `${money(outstanding)} outstanding. Enter amounts that add up to the full balance.`
                        : received < outstanding
                            ? `${money(outstanding - received)} still unallocated — partial payments are not allowed.`
                            : `Exceeds the outstanding balance by ${money(received - outstanding)}.`;
        }

        const cardRows = rows().filter(row => amountOf(row) > 0 && ['CreditCard', 'DebitCard'].includes(row.querySelector('[data-split-method]')?.value));
        const checks = {
            invoice: hasInvoice,
            full: fullyAllocated,
            refs: cardRows.every(row => (row.querySelector('[data-split-reference]')?.value || '').trim() !== '')
        };

        form.querySelectorAll('[data-check]').forEach(span => span.classList.toggle('complete', !!checks[span.dataset.check]));
        const percent = Math.round(Object.values(checks).filter(Boolean).length / 3 * 100);
        if (meter) meter.setAttribute('value', percent.toString());
        if (meterValue) meterValue.textContent = `${percent}%`;
    };

    invoiceSelect?.addEventListener('change', () => {
        const invoice = selectedInvoice();
        while (rows().length > 1) rows()[rows().length - 1].remove();
        const row = rows()[0];
        if (row) {
            row.querySelector('[data-split-method]').value = 'Cash';
            row.querySelector('[data-split-amount]').value = invoice ? (Number(invoice.outstanding) || 0).toFixed(2) : '';
            row.querySelector('[data-split-reference]').value = '';
        }
        reindex();
        refresh();
    });

    addButton?.addEventListener('click', () => {
        if (!template || !rowsWrap) return;
        rowsWrap.insertAdjacentHTML('beforeend', template.innerHTML);
        rowsWrap.lastElementChild?.querySelector('[data-split-amount]')?.focus();
        reindex();
        refresh();
    });

    rowsWrap?.addEventListener('click', event => {
        const button = event.target.closest('[data-split-remove]');
        if (!button || rows().length <= 1) return;
        button.closest('[data-split-row]')?.remove();
        reindex();
        refresh();
    });

    form.addEventListener('input', event => {
        if (event.target.closest('[data-split-row]') || event.target.matches('[name="PaymentDate"]')) refresh();
    });

    form.addEventListener('submit', reindex);

    reindex();
    refresh();
})();
