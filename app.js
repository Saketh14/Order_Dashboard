// ---------- Dummy Data ----------
const STATUSES = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
const PRODUCTS = ["Wireless Mouse", "Gaming Keyboard", "USB-C Hub", "4K Monitor", "Laptop Stand", "Desk Lamp", "Noise-cancel Headphones", "Portable SSD", "Webcam Pro", "Microphone"];

function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

// Generate 40 orders across the last 45 days
const today = new Date();
const orders = Array.from({ length: 40 }).map((_, i) => {
    const daysAgo = randInt(0, 45);
    const date = new Date(today); date.setDate(today.getDate() - daysAgo);
    const id = 100100 + i;
    const items = Array.from({ length: randInt(1, 4) }).map(() => ({
        name: randomFrom(PRODUCTS),
        qty: randInt(1, 3),
        price: randInt(15, 250) + (Math.random() < 0.5 ? .99 : .49)
    }));
    const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0);
    const shipping = subtotal > 150 ? 0 : 7.95;
    const tax = +(subtotal * 0.085).toFixed(2);
    const total = +(subtotal + shipping + tax).toFixed(2);
    const status = randomFrom(STATUSES);
    const customerFirst = randomFrom(["Ava", "Liam", "Noah", "Olivia", "Mia", "Lucas", "Emma", "Ethan", "Sophia", "Kiran", "Arjun", "Neha", "Zoe", "Leo", "Nina"]);
    const customerLast = randomFrom(["Patel", "Nguyen", "Garcia", "Brown", "Khan", "Chen", "Davis", "Lopez", "Kim", "Singh", "Williams"]);
    const email = `${customerFirst.toLowerCase()}.${customerLast.toLowerCase()}@example.com`;
    return { id, date: +date, status, items, subtotal: +subtotal.toFixed(2), shipping, tax, total, customer: `${customerFirst} ${customerLast}`, email };
});

// ---------- State ----------
const state = {
    query: "",
    status: "",
    from: "",
    to: "",
    sort: "date_desc",
    page: 1,
    pageSize: 8
};

// ---------- Helpers ----------
const $ = (sel) => document.querySelector(sel);
function fmtCurrency(n) { return n.toLocaleString(undefined, { style: "currency", currency: "USD" }); }
function fmtDate(ts) { return new Date(ts).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" }); }
function showToast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 1800); }

// ---------- Filters & Sorting ----------
function applyFilters(data) {
    const q = state.query.trim().toLowerCase();
    let out = data.filter(o => {
        const matchesQ = !q || `${o.id}`.includes(q) || o.customer.toLowerCase().includes(q) || o.email.toLowerCase().includes(q);
        const matchesStatus = !state.status || o.status === state.status;
        const matchesFrom = !state.from || o.date >= +new Date(state.from);
        const matchesTo = !state.to || o.date <= +new Date(state.to) + 24 * 60 * 60 * 1000 - 1; // inclusive end
        return matchesQ && matchesStatus && matchesFrom && matchesTo;
    });

    switch (state.sort) {
        case "date_asc": out.sort((a, b) => a.date - b.date); break;
        case "total_desc": out.sort((a, b) => b.total - a.total); break;
        case "total_asc": out.sort((a, b) => a.total - b.total); break;
        default: out.sort((a, b) => b.date - a.date); // date_desc
    }

    return out;
}

function paginate(list) {
    const start = (state.page - 1) * state.pageSize;
    return list.slice(start, start + state.pageSize);
}

// ---------- Rendering ----------
function renderKPIs(data) {
    $("#kpiTotal").textContent = data.length;
    $("#kpiPending").textContent = data.filter(o => o.status === "Pending").length;
    $("#kpiShipped").textContent = data.filter(o => o.status === "Shipped").length;
    const revenue = data.filter(o => o.status !== "Cancelled").reduce((s, o) => s + o.total, 0);
    $("#kpiRevenue").textContent = fmtCurrency(revenue);
}

function renderTable(data) {
    const body = $("#ordersBody");
    body.innerHTML = "";
    data.forEach(o => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
      <td>#${o.id}</td>
      <td>
        <div>${o.customer}</div>
        <div class="muted" style="font-size:12px">${o.email}</div>
      </td>
      <td><span class="status ${o.status}">${o.status}</span></td>
      <td>${fmtDate(o.date)}</td>
      <td>${fmtCurrency(o.total)}</td>`;
        tr.addEventListener("click", () => openDetails(o));
        body.appendChild(tr);
    });
}

function renderPager(total) {
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    state.page = Math.min(state.page, totalPages);
    $("#pageInfo").textContent = `Page ${state.page} / ${totalPages}`;
    $("#prevPage").disabled = state.page <= 1;
    $("#nextPage").disabled = state.page >= totalPages;
    $("#resultsCount").textContent = `${total} result${total === 1 ? "" : "s"}`;
}

function render() {
    const filtered = applyFilters(orders);
    renderKPIs(filtered);
    renderPager(filtered.length);
    const pageData = paginate(filtered);
    renderTable(pageData);
}

// ---------- Modal ----------
function openDetails(o) {
    $("#modalTitle").textContent = `Order #${o.id}`;
    const itemsHTML = o.items.map(it => `<tr><td>${it.name}</td><td>${it.qty}</td><td>${fmtCurrency(it.price)}</td><td>${fmtCurrency(it.qty * it.price)}</td></tr>`).join("");
    $("#modalBody").innerHTML = `
    <div class="detail-grid" style="margin-bottom:12px">
      <div class="item"><div class="label">Customer</div><div class="value">${o.customer}</div></div>
      <div class="item"><div class="label">Email</div><div class="value">${o.email}</div></div>
      <div class="item"><div class="label">Status</div><div class="value"><span class="status ${o.status}">${o.status}</span></div></div>
      <div class="item"><div class="label">Date</div><div class="value">${fmtDate(o.date)}</div></div>
    </div>
    <div class="card" style="padding:0">
      <table class="orders" style="width:100%">
        <thead>
          <tr><th style="padding:10px">Item</th><th style="padding:10px">Qty</th><th style="padding:10px">Price</th><th style="padding:10px">Subtotal</th></tr>
        </thead>
        <tbody>${itemsHTML}</tbody>
      </table>
    </div>
    <div class="detail-grid" style="margin-top:12px">
      <div class="item"><div class="label">Subtotal</div><div class="value">${fmtCurrency(o.subtotal)}</div></div>
      <div class="item"><div class="label">Shipping</div><div class="value">${fmtCurrency(o.shipping)}</div></div>
      <div class="item"><div class="label">Tax</div><div class="value">${fmtCurrency(o.tax)}</div></div>
      <div class="item"><div class="label">Total</div><div class="value">${fmtCurrency(o.total)}</div></div>
    </div>
  `;
    $("#modal").classList.add("show");
}

function closeModal() { $("#modal").classList.remove("show"); }

// ---------- Export ----------
function exportCSV(rows) {
    const headers = ["id", "date", "status", "customer", "email", "subtotal", "shipping", "tax", "total"];
    const lines = [headers.join(",")];
    rows.forEach(o => {
        const vals = [o.id, new Date(o.date).toISOString(), o.status, o.customer, o.email, o.subtotal, o.shipping, o.tax, o.total];
        lines.push(vals.map(v => `"${String(v).replaceAll('"', '""')}"`).join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `orders_${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
}

// ---------- Events ----------
function bindEvents() {
    $("#searchInput").addEventListener("input", e => { state.query = e.target.value; state.page = 1; render(); });
    $("#statusSelect").addEventListener("change", e => { state.status = e.target.value; state.page = 1; render(); });
    $("#fromDate").addEventListener("change", e => { state.from = e.target.value; state.page = 1; render(); });
    $("#toDate").addEventListener("change", e => { state.to = e.target.value; state.page = 1; render(); });
    $("#sortSelect").addEventListener("change", e => { state.sort = e.target.value; render(); });

    $("#prevPage").addEventListener("click", () => { if (state.page > 1) { state.page--; render(); } });
    $("#nextPage").addEventListener("click", () => { state.page++; render(); });

    $("#resetBtn").addEventListener("click", () => {
        state.query = ""; state.status = ""; state.from = ""; state.to = ""; state.sort = "date_desc"; state.page = 1;
        ["#searchInput", "#fromDate", "#toDate"].forEach(sel => $(sel).value = "");
        $("#statusSelect").value = ""; $("#sortSelect").value = "date_desc";
        render(); showToast("Filters reset");
    });

    $("#exportCsvBtn").addEventListener("click", () => {
        const filtered = applyFilters(orders);
        exportCSV(filtered);
        showToast("Exported filtered orders to CSV");
    });

    // modal close handlers
    document.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeModal));
    $("#modal").addEventListener("click", (e) => { if (e.target.classList.contains("modal")) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
}

// ---------- Init ----------
(function init() {
    bindEvents();
    render();
})();
