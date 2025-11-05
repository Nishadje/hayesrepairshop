const damageButtons = document.getElementById('damageButtons');
const inputsForm = document.getElementById('costForm');
const totalEl = document.getElementById('total');
const clearBtn = document.getElementById('clearBtn');
const themeToggle = document.getElementById('themeToggle');
const printBtn = document.getElementById('printBtn');
const copyBtn = document.getElementById('copyBtn');
const customerName = document.getElementById('customerName');
const customerCid = document.getElementById('customerCid');
const printMeta = document.getElementById('printMeta');
const towCheckbox = document.getElementById('towCheckbox');

let basePrice = 450; // default active USD
// USD only

function parseIntSafe(value) {
    const n = parseInt(value, 10);
    return Number.isNaN(n) ? 0 : n;
}

function recalc() {
    let sum = basePrice;
    const inputs = inputsForm.querySelectorAll('input');
    inputs.forEach(input => {
        const qty = parseIntSafe(input.value);
        const unit = parseIntSafe(input.getAttribute('data-unit'));
        sum += qty * unit;
    });
    if (towCheckbox && towCheckbox.checked) {
        sum += 100;
    }
    totalEl.textContent = `$${sum.toLocaleString()}`;
    localStorage.setItem('selections', JSON.stringify(getSelections()));
    updatePrintMeta();
    // animate total visibility bump
    totalEl.classList.remove('bump');
    // trigger reflow to restart animation
    void totalEl.offsetWidth;
    totalEl.classList.add('bump');
}

// currency functions removed

damageButtons.addEventListener('click', (e) => {
    if (e.target.closest('.chip')) {
        const btn = e.target.closest('.chip');
        basePrice = parseIntSafe(btn.getAttribute('data-price'));
        damageButtons.querySelectorAll('.chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        recalc();
    }
});

inputsForm.addEventListener('input', recalc);
if (towCheckbox) towCheckbox.addEventListener('change', recalc);

clearBtn.addEventListener('click', () => {
    inputsForm.querySelectorAll('input').forEach(i => i.value = 0);
    basePrice = 450;
    damageButtons.querySelectorAll('.chip').forEach((b, idx) => b.classList.toggle('active', idx === 0));
    customerName.value = '';
    customerCid.value = '';
    if (towCheckbox) towCheckbox.checked = false;
    recalc();
});

themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
});

printBtn.addEventListener('click', () => window.print());

function updatePrintMeta() {
    printMeta.textContent = buildPrintText();
}

window.addEventListener('beforeprint', updatePrintMeta);

function buildBaseDetails() {
    const active = damageButtons.querySelector('.chip.active');
    const level = active ? active.firstChild.textContent.trim() : 'Minor';
    const name = customerName.value.trim() || '—';
    const cid = customerCid.value.trim() || '—';
    const total = totalEl.textContent || '$0';
    const now = new Date();
    const date = now.toLocaleDateString();
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const receipt = `HRS-${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${now.getHours()}${now.getMinutes()}`;
    const itemNames = [
        'Doors',
        'Windows',
        'Tyres',
        'Motor Oil',
        'Advanced Repair Kit'
    ];
    const qtyLines = Array.from(inputsForm.querySelectorAll('input')).map((i, idx) => `${itemNames[idx]}: ${parseIntSafe(i.value) || 0}`);
    return { name, cid, date, time, receipt, level, qtyText: qtyLines.join('\n'), total };
}

function buildPrintText() {
    const d = buildBaseDetails();
    return `Customer: ${d.name}\nCID: ${d.cid}\nDate: ${d.date} ${d.time}\nReceipt No: ${d.receipt}\nDamage Level: ${d.level}\nTow: ${towCheckbox && towCheckbox.checked ? 'Yes' : 'No'}\n${d.qtyText}\nTotal: ${d.total}`;
}

function buildCopyText() {
    const d = buildBaseDetails();
    const shop = 'Hayes Repair Shop';
    const items = d.qtyText.split('\n');
    // Spacing pattern (per request):
    // Title + 1 blank line, Date, Damage (no blank between), 1 blank line, items, 1 blank line, Total
    return [
        shop,
        '',
        `Date: ${d.date} ${d.time}`,
        `Damage Level: ${d.level}`,
        '',
        `Tow: ${towCheckbox && towCheckbox.checked ? 'Yes' : 'No'}`,
        ...items,
        '',
        `Total: ${d.total}`
    ].join('\n');
}

copyBtn.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(buildCopyText());
        showToast('Details copied');
    } catch (e) {
        console.error(e);
        alert('Copy failed. You can select and copy manually.');
    }
});

function showToast(message) {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        toast.style.position = 'fixed';
        toast.style.bottom = '16px';
        toast.style.right = '16px';
        toast.style.padding = '10px 14px';
        toast.style.background = '#1e40ff';
        toast.style.color = '#fff';
        toast.style.borderRadius = '10px';
        toast.style.boxShadow = '0 10px 20px rgba(30,64,255,.25)';
        toast.style.zIndex = '9999';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.opacity = '1';
    setTimeout(() => { toast.style.opacity = '0'; }, 1200);
}

function getSelections() {
    return {
        base: basePrice,
        inputs: Array.from(inputsForm.querySelectorAll('input')).map(i => parseIntSafe(i.value)),
        name: customerName.value.trim(),
        cid: customerCid.value.trim(),
        tow: !!(towCheckbox && towCheckbox.checked),
    };
}

function restoreSelections() {
    // currency and theme
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') document.body.classList.add('dark');

    const saved = JSON.parse(localStorage.getItem('selections') || 'null');
    if (!saved) return recalc();
    basePrice = saved.base || 450;
    const chips = damageButtons.querySelectorAll('.chip');
    chips.forEach(c => c.classList.remove('active'));
    const active = Array.from(chips).find(c => parseIntSafe(c.getAttribute('data-price')) === basePrice);
    if (active) active.classList.add('active'); else chips[0].classList.add('active');
    Array.from(inputsForm.querySelectorAll('input')).forEach((i, idx) => {
        i.value = saved.inputs && typeof saved.inputs[idx] === 'number' ? saved.inputs[idx] : 0;
    });
    customerName.value = saved.name || '';
    customerCid.value = saved.cid || '';
    if (towCheckbox) towCheckbox.checked = !!saved.tow;
    recalc();
}

// initial
restoreSelections();


