const STORAGE_KEY = 'villa_soleil_bookings_v1';

const BASE_RATE = 2400; // EUR per night
const PACKAGES = {
  exclusive: { label: 'Full Villa Exclusive', addPerNight: 0 },
  chef: { label: 'Private Chef & Dining', addPerNight: 450 },
  yacht: { label: 'Spa & Sunset Yacht', addPerNight: 680 },
};
const EXTRAS = {
  transfer: { label: 'Chauffeur Airport Transfer', price: 180 },
  heatedPool: { label: 'Pre-Heated Infinity Pool', price: 120 },
  champagne: { label: 'Vintage Welcome Champagne', price: 95 },
};

function fmtDate(d) {
  return d.toISOString().split('T')[0];
}

function fmtMoney(n) {
  return `€${Math.round(n).toLocaleString('en-US')}`;
}

function loadSavedBookings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveBooking(entry) {
  try {
    const list = loadSavedBookings();
    list.unshift(entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 6)));
  } catch {
    // ignore storage quota issues
  }
}

export function initBooking() {
  const modal = document.querySelector('#booking-modal');
  const openBtn = document.querySelector('#book-toggle');
  const closeBtn = document.querySelector('#booking-close');
  const backdrop = document.querySelector('#booking-backdrop');

  const formView = document.querySelector('#booking-form-view');
  const confirmView = document.querySelector('#booking-confirm-view');
  const historyView = document.querySelector('#booking-history-view');
  const form = document.querySelector('#booking-form');

  const checkInEl = document.querySelector('#bk-checkin');
  const checkOutEl = document.querySelector('#bk-checkout');
  const guestDec = document.querySelector('#bk-guest-dec');
  const guestInc = document.querySelector('#bk-guest-inc');
  const guestCountEl = document.querySelector('#bk-guest-count');
  const nameEl = document.querySelector('#bk-name');
  const emailEl = document.querySelector('#bk-email');
  const notesEl = document.querySelector('#bk-notes');
  const errorEl = document.querySelector('#bk-error');

  const summaryNights = document.querySelector('#bk-sum-nights');
  const summaryStay = document.querySelector('#bk-sum-stay');
  const summaryExtras = document.querySelector('#bk-sum-extras');
  const summaryTax = document.querySelector('#bk-sum-tax');
  const summaryTotal = document.querySelector('#bk-sum-total');

  const confirmRef = document.querySelector('#bk-confirm-ref');
  const confirmDetails = document.querySelector('#bk-confirm-details');
  const historyList = document.querySelector('#bk-history-list');
  const historyBtn = document.querySelector('#bk-view-history');
  const historyBack = document.querySelector('#bk-history-back');
  const newBookingBtn = document.querySelector('#bk-new-btn');

  if (!modal || !openBtn || !form) return;

  // Default dates: tomorrow -> +3 nights
  const today = new Date();
  const inDate = new Date(today);
  inDate.setDate(today.getDate() + 1);
  const outDate = new Date(today);
  outDate.setDate(today.getDate() + 4);
  checkInEl.min = fmtDate(today);
  checkInEl.value = fmtDate(inDate);
  checkOutEl.min = fmtDate(inDate);
  checkOutEl.value = fmtDate(outDate);

  let guests = 4;

  function calcNights() {
    const d1 = new Date(checkInEl.value);
    const d2 = new Date(checkOutEl.value);
    const diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
    return Number.isFinite(diff) && diff > 0 ? diff : 0;
  }

  function getSelectedPackage() {
    const checked = form.querySelector('input[name="bk-package"]:checked');
    return checked ? checked.value : 'exclusive';
  }

  function getSelectedExtras() {
    return Array.from(form.querySelectorAll('input[name="bk-extra"]:checked')).map((el) => el.value);
  }

  function updateSummary() {
    const nights = calcNights();
    const pkgKey = getSelectedPackage();
    const pkg = PACKAGES[pkgKey] || PACKAGES.exclusive;
    const extras = getSelectedExtras();
    const extrasTotal = extras.reduce((sum, key) => sum + (EXTRAS[key]?.price || 0), 0);

    const stayTotal = nights * (BASE_RATE + pkg.addPerNight);
    const subTotal = stayTotal + extrasTotal;
    const tax = subTotal * 0.1;
    const grand = subTotal + tax;

    summaryNights.textContent =
      nights > 0 ? `${nights} night${nights > 1 ? 's' : ''} · ${guests} guest${guests > 1 ? 's' : ''}` : 'Select valid dates';
    summaryStay.textContent = fmtMoney(stayTotal);
    summaryExtras.textContent = fmtMoney(extrasTotal);
    summaryTax.textContent = fmtMoney(tax);
    summaryTotal.textContent = fmtMoney(grand);

    return { nights, pkgKey, pkg, extras, extrasTotal, stayTotal, tax, grand };
  }

  function showPane(pane) {
    formView.classList.toggle('is-active', pane === 'form');
    confirmView.classList.toggle('is-active', pane === 'confirm');
    historyView.classList.toggle('is-active', pane === 'history');
  }

  function openModal() {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    errorEl.textContent = '';
    updateSummary();
    refreshHistoryCount();
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function refreshHistoryCount() {
    const list = loadSavedBookings();
    historyBtn.textContent = list.length ? `Saved (${list.length})` : 'Saved';
    historyBtn.style.display = list.length ? 'inline-flex' : 'none';
  }

  function renderHistory() {
    const list = loadSavedBookings();
    if (!list.length) {
      historyList.innerHTML = `<div class="bk-empty">No saved reservations yet.</div>`;
      return;
    }
    historyList.innerHTML = list
      .map(
        (b) => `
        <div class="bk-history-item">
          <div class="bk-hi-top">
            <strong>${b.ref}</strong>
            <span>${fmtMoney(b.total)}</span>
          </div>
          <div class="bk-hi-meta">${b.checkIn} → ${b.checkOut} · ${b.nights}n · ${b.guests} guests</div>
          <div class="bk-hi-sub">${b.name} · ${b.packageLabel}</div>
        </div>`
      )
      .join('');
  }

  // Events
  openBtn.addEventListener('click', openModal);
  closeBtn.addEventListener('click', closeModal);
  backdrop.addEventListener('click', closeModal);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });

  guestDec.addEventListener('click', () => {
    guests = Math.max(1, guests - 1);
    guestCountEl.textContent = String(guests);
    updateSummary();
  });
  guestInc.addEventListener('click', () => {
    guests = Math.min(10, guests + 1);
    guestCountEl.textContent = String(guests);
    updateSummary();
  });

  checkInEl.addEventListener('change', () => {
    const nextMin = new Date(checkInEl.value);
    if (!Number.isNaN(nextMin.getTime())) {
      nextMin.setDate(nextMin.getDate() + 1);
      checkOutEl.min = fmtDate(nextMin);
      if (new Date(checkOutEl.value) <= new Date(checkInEl.value)) {
        checkOutEl.value = fmtDate(nextMin);
      }
    }
    updateSummary();
  });
  checkOutEl.addEventListener('change', updateSummary);
  form.querySelectorAll('input[name="bk-package"], input[name="bk-extra"]').forEach((el) => {
    el.addEventListener('change', updateSummary);
  });

  historyBtn.addEventListener('click', () => {
    renderHistory();
    showPane('history');
  });
  historyBack.addEventListener('click', () => showPane('form'));
  newBookingBtn.addEventListener('click', () => {
    form.reset();
    guests = 4;
    guestCountEl.textContent = '4';
    checkInEl.value = fmtDate(inDate);
    checkOutEl.value = fmtDate(outDate);
    updateSummary();
    showPane('form');
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { nights, pkg, extras, grand } = updateSummary();
    const name = nameEl.value.trim();
    const email = emailEl.value.trim();

    if (nights < 1) {
      errorEl.textContent = 'Please choose a check-out date after check-in.';
      return;
    }
    if (name.length < 2) {
      errorEl.textContent = 'Please enter your full name.';
      nameEl.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errorEl.textContent = 'Please enter a valid email address.';
      emailEl.focus();
      return;
    }

    errorEl.textContent = '';
    const ref = `VS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const record = {
      ref,
      name,
      email,
      notes: notesEl.value.trim(),
      checkIn: checkInEl.value,
      checkOut: checkOutEl.value,
      nights,
      guests,
      packageLabel: pkg.label,
      extras: extras.map((k) => EXTRAS[k]?.label).filter(Boolean),
      total: grand,
      createdAt: new Date().toISOString(),
    };
    saveBooking(record);
    refreshHistoryCount();

    confirmRef.textContent = ref;
    confirmDetails.innerHTML = `
      <div><span>Guest</span><strong>${record.name}</strong></div>
      <div><span>Dates</span><strong>${record.checkIn} → ${record.checkOut}</strong></div>
      <div><span>Stay</span><strong>${record.nights} night${record.nights > 1 ? 's' : ''} · ${record.guests} guests</strong></div>
      <div><span>Package</span><strong>${record.packageLabel}</strong></div>
      ${record.extras.length ? `<div><span>Extras</span><strong>${record.extras.join(', ')}</strong></div>` : ''}
      <div class="bk-conf-total"><span>Total (incl. 10% tax)</span><strong>${fmtMoney(record.total)}</strong></div>
    `;
    showPane('confirm');
  });

  // Expose helper so hotspot card or shortcuts can open booking cleanly
  refreshHistoryCount();
  updateSummary();
  return { open: openModal, close: closeModal };
}
