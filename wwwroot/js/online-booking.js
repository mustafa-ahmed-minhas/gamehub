(function () {
    const root = document.querySelector('[data-online-booking]');
    const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
    const toast = (type, title, message) => {
        if (window.GameHubToast) window.GameHubToast.show({ type, title, message });
        else alert(message);
    };

    if (root) {
        const form = document.querySelector('[data-booking-form]');
        const dateInput = document.querySelector('[data-booking-date]');
        const durationHidden = document.querySelector('[data-duration-hidden]');
        const slotGrid = document.querySelector('[data-slot-grid]');
        const slotState = document.querySelector('[data-slot-state]');
        const slotCart = document.querySelector('[data-slot-cart]');
        const slotCartList = document.querySelector('[data-slot-cart-list]');
        const slotCartCount = document.querySelector('[data-slot-cart-count]');
        const slotCartInputs = document.querySelector('[data-slot-cart-inputs]');
        const summarySlotList = document.querySelector('[data-summary-slots]');
        const maxSlots = Math.max(1, Number(root.dataset.maxSlots) || 5);
        const playerCount = document.querySelector('[data-player-count]');
        const token = form?.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
        const currency = document.querySelector('[data-summary-total]')?.textContent || '';
        const customerPanel = document.querySelector('[data-customer-panel]');
        const courtOptions = Array.from(document.querySelectorAll('[data-court-option]'));
        const courtInput = document.querySelector('[data-booking-court]');
        const courtCapacityById = new Map(courtOptions.map((button) => [Number(button.dataset.courtOption), Number(button.dataset.courtCapacity) || 0]));
        const courtNameById = new Map(courtOptions.map((button) => [Number(button.dataset.courtOption), button.dataset.courtName || 'Court']));
        const courtSportNameById = new Map(courtOptions.map((button) => [Number(button.dataset.courtOption), button.dataset.courtSportName || 'Sport']));
        let activeCourtId = Number(root.dataset.courtId) || Number(courtInput?.value) || 0;
        const courtIdOf = (slot) => slot.courtId || activeCourtId;
        const cart = [];

        const slotKey = (courtId, date, start, duration) => `${courtId}|${date}|${start}|${duration}`;
        const currentKey = (start) => slotKey(activeCourtId, dateInput?.value, start, durationHidden?.value);

        function selectCourt(id, reload = true) {
            const courtId = Number(id);
            if (!courtId) return;
            activeCourtId = courtId;
            root.dataset.courtId = String(courtId);
            if (courtInput) courtInput.value = String(courtId);
            const sportId = courtOptions.find((button) => Number(button.dataset.courtOption) === courtId)?.dataset.courtSport;
            if (sportId) root.dataset.sportId = sportId;
            courtOptions.forEach((button) => button.classList.toggle('selected', Number(button.dataset.courtOption) === courtId));
            syncPlayerLimit();
            markGridSelections();
            if (reload) loadSlots();
        }

        courtOptions.forEach((button) => {
            button.addEventListener('click', () => selectCourt(button.dataset.courtOption));
        });

        document.querySelectorAll('[data-quick-date]').forEach((button) => {
            button.addEventListener('click', () => {
                dateInput.value = button.dataset.quickDate;
                loadSlots();
            });
        });

        document.querySelectorAll('[data-duration]').forEach((button) => {
            button.addEventListener('click', () => {
                document.querySelectorAll('[data-duration]').forEach((item) => item.classList.remove('selected'));
                button.classList.add('selected');
                durationHidden.value = button.dataset.duration;
                loadSlots();
            });
        });

        dateInput?.addEventListener('change', () => { loadSlots(); loadMembershipSummary(); });
        playerCount?.addEventListener('input', () => {
            document.querySelector('[data-summary-players]').textContent = playerCount.value || '1';
            calculatePrice();
        });

        document.querySelector('[data-slot-cart-clear]')?.addEventListener('click', () => {
            cart.length = 0;
            syncCart();
        });

        async function loadSlots() {
            if (!dateInput?.value || !durationHidden?.value || !activeCourtId) return;
            const courtName = courtNameById.get(activeCourtId) || 'court';
            slotState.textContent = 'Loading live availability...';
            slotGrid.innerHTML = Array.from({ length: 6 }).map(() => '<button class="slot-card" disabled><strong>Loading</strong><span>Please wait</span></button>').join('');
            try {
                const url = `${root.dataset.availabilityUrl}?courtId=${activeCourtId}&bookingDate=${dateInput.value}&durationMinutes=${durationHidden.value}`;
                const response = await fetch(url);
                const data = await response.json();
                if (!data.success) {
                    slotState.textContent = data.message || 'Could not load slots.';
                    slotGrid.innerHTML = '';
                    return;
                }

                slotState.textContent = data.slots.length ? `${courtName} · Select one or more available times below.` : `${courtName} · No schedule or available slots for this selection.`;
                slotGrid.innerHTML = data.slots.map((slot) => `
                    <button type="button" class="slot-card" ${slot.isAvailable ? '' : 'disabled'} data-slot-start="${escapeHtml(slot.startTime)}" data-slot-display="${escapeHtml(slot.displayTime)}" data-slot-price="${escapeHtml(slot.formattedPrice)}">
                        <strong>${escapeHtml(slot.displayTime)}</strong>
                        <span class="slot-price">${escapeHtml(slot.formattedPrice)}</span>
                        <small>${slot.isAvailable ? 'Available' : (escapeHtml(slot.unavailableReason) || 'Unavailable')}</small>
                        <em class="slot-badge">${escapeHtml(slot.pricingLabel)}</em>
                    </button>`).join('');

                slotGrid.querySelectorAll('[data-slot-start]').forEach((button) => {
                    button.addEventListener('click', () => toggleSlot(button));
                });
                markGridSelections();
            } catch {
                slotState.textContent = 'Availability could not be loaded. Please try again.';
                slotGrid.innerHTML = '';
            }
        }

        function toggleSlot(button) {
            if (!dateInput?.value || !durationHidden?.value || !activeCourtId) return;
            const key = currentKey(button.dataset.slotStart);
            const existing = cart.findIndex((slot) => slot.key === key);
            if (existing >= 0) {
                cart.splice(existing, 1);
            } else {
                if (cart.length >= maxSlots) {
                    toast('warning', 'Slot Limit Reached', `You can select a maximum of ${maxSlots} slots per booking, including across different dates and courts.`);
                    return;
                }
                cart.push({
                    key,
                    courtId: activeCourtId,
                    courtName: courtNameById.get(activeCourtId) || 'Court',
                    date: dateInput.value,
                    start: button.dataset.slotStart,
                    display: button.dataset.slotDisplay,
                    price: button.dataset.slotPrice,
                    duration: Number(durationHidden.value)
                });
            }
            syncCart();
        }

        function markGridSelections() {
            slotGrid?.querySelectorAll('[data-slot-start]').forEach((button) => {
                button.classList.toggle('in-cart', cart.some((slot) => slot.key === currentKey(button.dataset.slotStart)));
            });
        }

        function syncPlayerLimit() {
            if (!playerCount) return;
            const courtsInCart = [...new Set(cart.map((slot) => courtIdOf(slot)))];
            const ids = courtsInCart.length ? courtsInCart : (activeCourtId ? [activeCourtId] : []);
            const capacities = ids.map((id) => courtCapacityById.get(id) || 0).filter((value) => value > 0);
            const capacity = capacities.length ? Math.min(...capacities) : Number(playerCount.max) || 4;
            playerCount.max = String(capacity);
            if (Number(playerCount.value) > capacity) playerCount.value = String(capacity);
            const playersLabel = document.querySelector('[data-summary-players]');
            if (playersLabel) playersLabel.textContent = playerCount.value || '1';
        }

        function syncCart() {
            const ordered = [...cart].sort((a, b) => a.date === b.date
                ? (a.start === b.start ? a.courtId - b.courtId : a.start.localeCompare(b.start))
                : a.date.localeCompare(b.date));
            if (slotCart) slotCart.hidden = ordered.length === 0;
            if (slotCartCount) slotCartCount.textContent = String(ordered.length);
            if (slotCartList) {
                slotCartList.innerHTML = ordered.map((slot) => `
                    <li>
                        <span><i class="bi bi-calendar-check"></i> ${escapeHtml(slot.courtName)} · ${escapeHtml(slot.date)} · ${escapeHtml(slot.display)}</span>
                        <span>${escapeHtml(slot.price)} <button type="button" data-slot-remove="${escapeHtml(slot.key)}" aria-label="Remove slot"><i class="bi bi-x-lg"></i></button></span>
                    </li>`).join('');
                slotCartList.querySelectorAll('[data-slot-remove]').forEach((button) => {
                    button.addEventListener('click', () => {
                        const index = cart.findIndex((slot) => slot.key === button.dataset.slotRemove);
                        if (index >= 0) cart.splice(index, 1);
                        syncCart();
                    });
                });
            }
            if (slotCartInputs) {
                slotCartInputs.innerHTML = ordered.map((slot, index) => `
                    <input type="hidden" name="Slots[${index}].CourtId" value="${escapeHtml(String(courtIdOf(slot)))}" />
                    <input type="hidden" name="Slots[${index}].BookingDate" value="${escapeHtml(slot.date)}" />
                    <input type="hidden" name="Slots[${index}].StartTime" value="${escapeHtml(slot.start)}" />
                    <input type="hidden" name="Slots[${index}].DurationMinutes" value="${escapeHtml(String(slot.duration))}" />`).join('');
            }

            const first = ordered[0];
            const distinctCourts = [...new Set(ordered.map((slot) => slot.courtName))];
            const dateLabel = document.querySelector('[data-summary-date]');
            const timeLabel = document.querySelector('[data-summary-time]');
            const durationLabel = document.querySelector('[data-summary-pricing]');
            const statusBadge = document.querySelector('[data-summary-status]');
            const courtsLabel = document.querySelector('[data-summary-courts]');
            if (dateLabel) dateLabel.textContent = first ? (ordered.length > 1 ? `${ordered.length} sessions · ${distinctCourts.length} court${distinctCourts.length > 1 ? 's' : ''}` : first.date) : 'Not selected';
            if (timeLabel) timeLabel.textContent = first ? (ordered.length > 1 ? `${ordered.length} slots selected` : first.display) : 'Choose a slot';
            if (durationLabel) durationLabel.textContent = first ? `${first.duration} minutes` : 'Awaiting slot';
            if (statusBadge) statusBadge.textContent = first ? `${ordered.length}/${maxSlots} selected` : 'Awaiting slot';
            if (courtsLabel) courtsLabel.textContent = distinctCourts.length ? distinctCourts.join(' · ') : 'Not selected';
            const sportLabel = document.querySelector('[data-summary-sport]');
            if (sportLabel) {
                const sports = [...new Set(ordered.map((slot) => courtSportNameById.get(courtIdOf(slot)) || 'Sport'))];
                sportLabel.textContent = sports.length ? sports.join(' · ') : (courtSportNameById.get(activeCourtId) || sportLabel.textContent);
            }
            if (summarySlotList) {
                summarySlotList.hidden = ordered.length < 2;
                summarySlotList.innerHTML = ordered.map((slot) => `<li><span>${escapeHtml(slot.date)} · ${escapeHtml(slot.courtName)}</span><strong>${escapeHtml(slot.display)}</strong></li>`).join('');
            }

            syncPlayerLimit();
            markGridSelections();
            calculatePrice();
        }

        async function loadCustomerSummary() {
            if (!customerPanel) return;
            const url = root.dataset.customerUrl;
            if (!url) {
                customerPanel.innerHTML = '<span class="summary-empty">No account summary available.</span>';
                return;
            }
            customerPanel.innerHTML = '<span class="loading-line">Loading customer summary...</span>';
            try {
                const response = await fetch(url);
                if (!response.ok) throw new Error(`Failed to load customer summary (${response.status})`);
                const data = await response.json();
                renderCustomerSummary(data);
            } catch {
                customerPanel.innerHTML = '<span class="summary-empty">Could not load your account summary. Please refresh to try again.</span>';
            }
        }

        function renderCustomerSummary(data) {
            const account = data && data.success === true ? data.customer : null;
            if (!account) {
                const message = (data && data.message) || 'No account summary available. Please sign in to continue.';
                customerPanel.innerHTML = `<span class="summary-empty">${escapeHtml(message)}</span>`;
                return;
            }
            customerPanel.innerHTML = `
                <i class="bi bi-person-badge"></i>
                <div class="customer-summary-fields">
                    <h3>${escapeHtml(account.fullName || 'Customer')}</h3>
                    <dl>
                        <div><dt>Code</dt><dd>${escapeHtml(account.customerCode || '—')}</dd></div>
                        <div><dt>Email</dt><dd>${escapeHtml(account.email || '—')} <small class="${account.emailVerified ? 'summary-verified' : 'summary-unverified'}">${account.emailVerified ? 'Verified' : 'Unverified'}</small></dd></div>
                        <div><dt>Phone</dt><dd>${escapeHtml(account.primaryPhone || '—')}</dd></div>
                        <div><dt>Membership</dt><dd>${escapeHtml(account.membershipStatus || 'Non-Member')}</dd></div>
                        <div><dt>Loyalty Points</dt><dd>${escapeHtml(String(account.loyaltyPoints ?? 0))}</dd></div>
                    </dl>
                    <p class="summary-membership-note" data-summary-membership>Checking membership...</p>
                </div>`;
            loadMembershipSummary();
        }

        async function loadMembershipSummary() {
            const line = document.querySelector('[data-summary-membership]');
            const url = root.dataset.membershipUrl;
            if (!line || !url || !root.dataset.sportId || !dateInput?.value) return;
            const params = new URLSearchParams({ sportId: root.dataset.sportId, bookingDate: dateInput.value, isPeakRate: 'false' });
            try {
                const response = await fetch(`${url}?${params}`);
                if (!response.ok) throw new Error(`Failed to load membership summary (${response.status})`);
                const data = await response.json();
                const membership = data && data.success === true ? data.membership : null;
                line.classList.remove('is-error');
                line.textContent = membership
                    ? membership.applies
                        ? `${membership.plan || 'Membership'} — ${membership.discountPercentage ?? 0}% off · ${membership.remainingHours ?? 0}h left · expires ${membership.expiryDate || 'N/A'}`
                        : (membership.message || 'No active membership.')
                    : (data && data.message) || 'No membership benefits available.';
            } catch {
                line.classList.add('is-error');
                line.textContent = 'Membership benefits unavailable.';
            }
        }

        async function calculatePrice() {
            const totalLabel = document.querySelector('[data-summary-total]');
            if (!cart.length) {
                if (totalLabel) totalLabel.textContent = '-';
                return;
            }
            const body = new URLSearchParams(new FormData(form));
            body.set('__RequestVerificationToken', token);
            try {
                const response = await fetch(root.dataset.calculateUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body
                });
                const data = await response.json();
                if (!data.success) {
                    if (totalLabel) totalLabel.textContent = data.message || 'Sign in to calculate';
                    return;
                }
                const price = data.price;
                const symbol = price.currencySymbol || 'Rs';
                document.querySelector('[data-summary-base]').textContent = `${symbol} ${Number(price.baseAmount).toLocaleString()}`;
                document.querySelector('[data-summary-discount]').textContent = `- ${symbol} ${Number(price.membershipDiscountAmount).toLocaleString()}`;
                document.querySelector('[data-summary-tax]').textContent = `${symbol} ${Number(price.taxAmount).toLocaleString()}`;
                if (totalLabel) totalLabel.textContent = `${symbol} ${Number(price.totalAmount).toLocaleString()}`;
            } catch {
                if (totalLabel) totalLabel.textContent = 'Unable to calculate';
            }
        }

        form?.addEventListener('submit', (event) => {
            if (!cart.length) {
                event.preventDefault();
                toast('warning', 'Select a Slot', 'Please select at least one available time slot before review.');
                return;
            }
            if (cart.length > maxSlots) {
                event.preventDefault();
                toast('warning', 'Slot Limit Reached', `You can select a maximum of ${maxSlots} slots per booking.`);
                return;
            }
            const button = document.querySelector('[data-review-submit]');
            if (button) {
                button.disabled = true;
                button.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Rechecking...';
            }
        });

        loadSlots();
        loadCustomerSummary();
    }

    const countdown = document.querySelector('[data-checkout-countdown]');
    if (countdown) {
        let remaining = Number(countdown.dataset.checkoutCountdown || 0);
        const render = () => {
            if (remaining <= 0) {
                countdown.textContent = 'Expired';
                countdown.classList.add('is-expired');
                const cta = document.querySelector('[data-checkout-continue]');
                if (cta) {
                    cta.removeAttribute('href');
                    cta.setAttribute('aria-disabled', 'true');
                    cta.setAttribute('tabindex', '-1');
                    cta.classList.add('disabled');
                    cta.textContent = 'Session Expired';
                }
                return;
            }
            const minutes = Math.floor(remaining / 60);
            const seconds = remaining % 60;
            countdown.textContent = `${minutes}:${seconds.toString().padStart(2, '0')} remaining`;
            remaining -= 1;
            window.setTimeout(render, 1000);
        };
        render();
    }

    document.querySelectorAll('.btn-premium, .btn-ghost-light').forEach((button) => {
        button.addEventListener('click', (event) => {
            const ripple = document.createElement('span');
            ripple.className = 'button-ripple';
            const rect = button.getBoundingClientRect();
            ripple.style.left = `${event.clientX - rect.left}px`;
            ripple.style.top = `${event.clientY - rect.top}px`;
            button.appendChild(ripple);
            window.setTimeout(() => ripple.remove(), 650);
        });
    });
})();
