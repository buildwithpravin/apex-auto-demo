const STORAGE_KEY = "apex_auto_app_v2";

const DEFAULT_STATE = {
  shop: {
    name: "Apex Auto Care",
    location: "New Industrial Area",
    hours: "Mon–Sat: 9:00 AM – 8:00 PM",
    phone: "919876543210",
    currency: "₹",
    holidayOverride: false
  },
  services: [
    { id: "s1", name: "Full Synthetic Oil & Filter Change", price: 2499, duration: "45 mins", category: "Maintenance", available: true },
    { id: "s2", name: "AC Gas Recharge & Leak Test", price: 1800, duration: "60 mins", category: "Cooling", available: true },
    { id: "s3", name: "Front Brake Pad Replacement", price: 1650, duration: "50 mins", category: "Brakes", available: true },
    { id: "s4", name: "Computerized OBD2 Diagnostics", price: 799, duration: "30 mins", category: "Diagnostics", available: true },
    { id: "s5", name: "Wheel Alignment & Balancing", price: 950, duration: "40 mins", category: "Tyres", available: true }
  ],
  reviews: [
    { id: "r1", author: "Rahul M.", rating: 5, text: "Fast turnaround and the final bill matched the online sheet exactly." },
    { id: "r2", author: "Priya K.", rating: 5, text: "Booked my AC service over WhatsApp in seconds. Cooling feels brand new." }
  ]
};

let state = loadState();
let cart = [];
let activeCategory = "All";

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : structuredClone(DEFAULT_STATE);
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function renderAll() {
  renderShop();
  renderCategories();
  renderServices();
  renderReviews();
  renderEstimateBar();
  renderOwnerPanels();
}

function renderShop() {
  const { name, location, hours, phone, holidayOverride } = state.shop;
  const cleanPhone = phone.replace(/[^\d]/g, "");

  document.getElementById("shopNameHeader").textContent = name;
  document.getElementById("shopLocationShort").textContent = location;
  document.getElementById("shopHoursText").textContent = hours;
  document.getElementById("shopPhoneText").textContent = `+${cleanPhone}`;
  document.getElementById("callNowBtn").href = `tel:+${cleanPhone}`;
  document.getElementById("waQuickBtn").href = `https://wa.me/${cleanPhone}`;
  document.getElementById("printShopName").textContent = name;
  document.getElementById("printShopMeta").textContent = `${location} | ${hours} | +${cleanPhone}`;

  const dot = document.getElementById("statusDot");
  const text = document.getElementById("shopStatusText");
  if (holidayOverride) {
    dot.classList.add("closed");
    text.textContent = "Closed Today";
  } else {
    dot.classList.remove("closed");
    text.textContent = "Open Now";
  }
}

function renderCategories() {
  const categories = ["All", ...new Set(state.services.map((s) => s.category))];
  if (!categories.includes(activeCategory)) activeCategory = "All";

  const row = document.getElementById("categoryChips");
  row.innerHTML = "";
  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `filter-chip${activeCategory === cat ? " active" : ""}`;
    btn.textContent = cat;
    btn.addEventListener("click", () => {
      activeCategory = cat;
      renderCategories();
      renderServices();
    });
    row.appendChild(btn);
  });
}

function renderServices() {
  const q = document.getElementById("serviceSearch").value.trim().toLowerCase();
  const list = document.getElementById("servicesList");
  list.innerHTML = "";

  const filtered = state.services.filter((s) => {
    const matchCat = activeCategory === "All" || s.category === activeCategory;
    const matchText = s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
    return matchCat && matchText;
  });

  document.getElementById("serviceCountBadge").textContent = `${filtered.length} item${filtered.length === 1 ? "" : "s"}`;

  filtered.forEach((s) => {
    const added = cart.includes(s.id);
    const card = document.createElement("div");
    card.className = `service-card${added ? " selected" : ""}${s.available ? "" : " unavailable"}`;
    card.innerHTML = `
      <div class="service-info">
        <h4>${escapeHtml(s.name)}</h4>
        <div class="service-meta">${escapeHtml(s.category)} • ${escapeHtml(s.duration)}</div>
      </div>
      <div class="service-right">
        <div class="service-price">${escapeHtml(state.shop.currency)}${Number(s.price).toLocaleString()}</div>
        <button class="add-btn no-print${added ? " added" : ""}" type="button" ${s.available ? "" : "disabled"}>
          ${!s.available ? "Unavailable" : added ? "Added ✓" : "+ Add"}
        </button>
      </div>
    `;
    const btn = card.querySelector("button");
    if (s.available) {
      btn.addEventListener("click", () => toggleCart(s.id));
    }
    list.appendChild(card);
  });
}

function renderReviews() {
  const list = document.getElementById("reviewsList");
  list.innerHTML = "";
  const avg = state.reviews.length
    ? (state.reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / state.reviews.length).toFixed(1)
    : "5.0";
  document.getElementById("avgRatingBadge").textContent = `★ ${avg}`;

  state.reviews.forEach((r) => {
    const card = document.createElement("div");
    card.className = "review-card";
    card.innerHTML = `
      <div class="stars">${"★".repeat(Math.min(5, Math.max(1, Number(r.rating) || 5)))}</div>
      <p>"${escapeHtml(r.text)}"</p>
      <div class="review-author">— ${escapeHtml(r.author)}</div>
    `;
    list.appendChild(card);
  });
}

function toggleCart(id) {
  cart = cart.includes(id) ? cart.filter((x) => x !== id) : [...cart, id];
  renderServices();
  renderEstimateBar();
}

function getSelectedServices() {
  return state.services.filter((s) => cart.includes(s.id));
}

function renderEstimateBar() {
  const selected = getSelectedServices();
  const bar = document.getElementById("estimateBar");
  if (!selected.length) {
    bar.classList.add("hidden");
    return;
  }
  const total = selected.reduce((sum, s) => sum + Number(s.price), 0);
  document.getElementById("estimateCount").textContent = `${selected.length} service${selected.length > 1 ? "s" : ""} selected`;
  document.getElementById("estimateTotal").textContent = `${state.shop.currency}${total.toLocaleString()}`;
  bar.classList.remove("hidden");
}

function openEstimateModal() {
  const selected = getSelectedServices();
  const items = document.getElementById("estimateItemsList");
  items.innerHTML = "";
  const total = selected.reduce((sum, s) => sum + Number(s.price), 0);

  selected.forEach((s) => {
    const row = document.createElement("div");
    row.className = "estimate-row";
    row.innerHTML = `<span>${escapeHtml(s.name)}</span><strong>${escapeHtml(state.shop.currency)}${Number(s.price).toLocaleString()}</strong>`;
    items.appendChild(row);
  });

  document.getElementById("modalEstimateTotal").textContent = `${state.shop.currency}${total.toLocaleString()}`;
  document.getElementById("estimateModal").classList.remove("hidden");
}

function sendWhatsApp() {
  const selected = getSelectedServices();
  if (!selected.length) return;
  const total = selected.reduce((sum, s) => sum + Number(s.price), 0);
  const date = document.getElementById("bookDate").value || "Flexible";
  const time = document.getElementById("bookTime").value || "Flexible";
  const vehicle = document.getElementById("bookVehicle").value.trim() || "Not specified";

  const msg = [
    `Hello ${state.shop.name}, I'd like to book:`,
    "",
    ...selected.map((s) => `• ${s.name}: ${state.shop.currency}${Number(s.price).toLocaleString()}`),
    "",
    `Total: ${state.shop.currency}${total.toLocaleString()}`,
    `Date: ${date}`,
    `Time: ${time}`,
    `Vehicle / Notes: ${vehicle}`
  ].join("\n");

  const cleanPhone = state.shop.phone.replace(/[^\d]/g, "");
  window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
}

function renderOwnerPanels() {
  const sList = document.getElementById("ownerServicesList");
  sList.innerHTML = "";
  state.services.forEach((s, idx) => {
    const item = document.createElement("div");
    item.className = "owner-item";
    item.innerHTML = `
      <input class="input" type="text" data-field="name" value="${escapeHtml(s.name)}" placeholder="Service name" />
      <div class="owner-row">
        <input class="input" type="number" data-field="price" value="${Number(s.price)}" placeholder="Price" />
        <input class="input" type="text" data-field="duration" value="${escapeHtml(s.duration)}" placeholder="Duration" />
      </div>
      <div class="owner-row">
        <input class="input" type="text" data-field="category" value="${escapeHtml(s.category)}" placeholder="Category" />
        <label style="white-space:nowrap; font-size:12px;">
          <input type="checkbox" data-field="available" ${s.available ? "checked" : ""} /> Active
        </label>
        <button class="btn btn-danger" type="button">Del</button>
      </div>
    `;
    item.querySelectorAll("[data-field]").forEach((el) => {
      el.addEventListener("change", () => {
        const f = el.dataset.field;
        state.services[idx][f] = f === "available" ? el.checked : f === "price" ? Number(el.value) || 0 : el.value;
        saveState();
        renderCategories();
        renderServices();
        renderEstimateBar();
        syncCsvBox();
      });
    });
    item.querySelector(".btn-danger").addEventListener("click", () => {
      state.services.splice(idx, 1);
      saveState();
      renderAll();
    });
    sList.appendChild(item);
  });

  document.getElementById("editShopName").value = state.shop.name;
  document.getElementById("editShopLocation").value = state.shop.location;
  document.getElementById("editShopHours").value = state.shop.hours;
  document.getElementById("editShopPhone").value = state.shop.phone;
  document.getElementById("editCurrency").value = state.shop.currency;
  document.getElementById("editHolidayToggle").checked = Boolean(state.shop.holidayOverride);

  const rList = document.getElementById("ownerReviewsList");
  rList.innerHTML = "";
  state.reviews.forEach((r, idx) => {
    const item = document.createElement("div");
    item.className = "owner-item";
    item.innerHTML = `
      <div class="owner-row">
        <input class="input" type="text" data-field="author" value="${escapeHtml(r.author)}" placeholder="Author" />
        <input class="input" style="max-width:68px;" type="number" min="1" max="5" data-field="rating" value="${Number(r.rating)}" />
        <button class="btn btn-danger" type="button">Del</button>
      </div>
      <input class="input" type="text" data-field="text" value="${escapeHtml(r.text)}" placeholder="Review text" />
    `;
    item.querySelectorAll("[data-field]").forEach((el) => {
      el.addEventListener("change", () => {
        const f = el.dataset.field;
        state.reviews[idx][f] = f === "rating" ? Number(el.value) || 5 : el.value;
        saveState();
        renderReviews();
      });
    });
    item.querySelector(".btn-danger").addEventListener("click", () => {
      state.reviews.splice(idx, 1);
      saveState();
      renderAll();
    });
    rList.appendChild(item);
  });

  syncCsvBox();
}

function syncCsvBox() {
  const header = "name,price,duration,category,available";
  const rows = state.services.map(
    (s) => `"${String(s.name).replace(/"/g, '""')}",${s.price},"${String(s.duration).replace(/"/g, '""')}","${String(s.category).replace(/"/g, '""')}",${s.available}`
  );
  document.getElementById("csvTextarea").value = [header, ...rows].join("\n");
}

function importCsv() {
  const raw = document.getElementById("csvTextarea").value.trim();
  if (!raw) return;
  const lines = raw.split(/\r?\n/).filter(Boolean);
  const start = lines[0].toLowerCase().startsWith("name,") ? 1 : 0;
  const parsed = [];

  for (let i = start; i < lines.length; i++) {
    const cols = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
    if (!cols || cols.length < 2) continue;
    const clean = (v) => String(v || "").replace(/^"|"$/g, "").replace(/""/g, '"').trim();
    parsed.push({
      id: `csv_${Date.now()}_${i}`,
      name: clean(cols[0]),
      price: Number(clean(cols[1])) || 0,
      duration: clean(cols[2]) || "30 mins",
      category: clean(cols[3]) || "General",
      available: clean(cols[4]).toLowerCase() !== "false"
    });
  }

  if (parsed.length) {
    state.services = parsed;
    saveState();
    renderAll();
  }
}

function exportCsv() {
  const blob = new Blob([document.getElementById("csvTextarea").value], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "services.csv";
  a.click();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

/* Events */
document.getElementById("serviceSearch").addEventListener("input", renderServices);
document.getElementById("printBtn").addEventListener("click", () => window.print());
document.getElementById("scrollServicesBtn").addEventListener("click", () => document.getElementById("servicesSection").scrollIntoView({ behavior: "smooth" }));
document.getElementById("scrollReviewsBtn").addEventListener("click", () => document.getElementById("reviewsSection").scrollIntoView({ behavior: "smooth" }));

document.getElementById("openEstimateModalBtn").addEventListener("click", openEstimateModal);
document.getElementById("closeEstimateModalBtn").addEventListener("click", () => document.getElementById("estimateModal").classList.add("hidden"));
document.getElementById("clearCartBtn").addEventListener("click", () => {
  cart = [];
  document.getElementById("estimateModal").classList.add("hidden");
  renderServices();
  renderEstimateBar();
});
document.getElementById("sendWhatsAppBtn").addEventListener("click", sendWhatsApp);

document.getElementById("openOwnerBtn").addEventListener("click", () => document.getElementById("ownerDrawer").classList.remove("hidden"));
document.getElementById("closeOwnerBtn").addEventListener("click", () => document.getElementById("ownerDrawer").classList.add("hidden"));

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

document.getElementById("addServiceBtn").addEventListener("click", () => {
  state.services.push({ id: `s_${Date.now()}`, name: "New Service", price: 500, duration: "30 mins", category: "General", available: true });
  saveState();
  renderAll();
});

document.getElementById("saveShopInfoBtn").addEventListener("click", () => {
  state.shop.name = document.getElementById("editShopName").value.trim() || state.shop.name;
  state.shop.location = document.getElementById("editShopLocation").value.trim();
  state.shop.hours = document.getElementById("editShopHours").value.trim();
  state.shop.phone = document.getElementById("editShopPhone").value.trim();
  state.shop.currency = document.getElementById("editCurrency").value.trim() || "₹";
  state.shop.holidayOverride = document.getElementById("editHolidayToggle").checked;
  saveState();
  renderAll();
});

document.getElementById("addReviewBtn").addEventListener("click", () => {
  state.reviews.push({ id: `r_${Date.now()}`, author: "New Customer", rating: 5, text: "Great service and transparent pricing!" });
  saveState();
  renderAll();
});

document.getElementById("importCsvBtn").addEventListener("click", importCsv);
document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);
document.getElementById("copyLinkBtn").addEventListener("click", async () => {
  await navigator.clipboard.writeText(window.location.href);
  alert("Page link copied!");
});
document.getElementById("resetDemoBtn").addEventListener("click", () => {
  state = structuredClone(DEFAULT_STATE);
  cart = [];
  saveState();
  renderAll();
});

renderAll();
