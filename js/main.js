import { PLANS, formatRSD, uid } from "./data.js";
import {
  getCart,
  setCart,
  clearCart,
  getPrefs,
  setPrefs,
  addOrder,
  getOrders,
  updateOrderStatus,
  deleteOrder,
  seedOrdersIfEmpty,
  getAdmins,
  addAdminUser,
  deleteAdminUser,
  adminLogin,
  adminLogout,
  isAdminLoggedIn,
  getSession,
  adminResetAll,
  adminResetAdmins,
} from "./storage.js";
import { qs, setHTML, toast } from "./ui.js";

/* =========================
   NAV ACTIVE (optional)
   ========================= */
function initNavActive() {
  const links = document.querySelectorAll(".nav-links a");
  const path = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  links.forEach((a) => {
    const href = (a.getAttribute("href") || "").toLowerCase();
    if (href === path) a.style.background = "rgba(0,79,72,.06)";
  });
}

/* =========================
   PLANS PAGE
   ========================= */
function renderPlansGrid(sel) {
  const grid = qs(sel);
  if (!grid) return;

  const cart = getCart();

  setHTML(
    grid,
    PLANS.map((p) => {
      const isSelected = cart?.planId === p.id;

      return `
        <div class="card plan">
          <div class="plan-top">
            <div class="plan-name">
              <strong>${p.name}</strong>
              <span class="pill">${p.tag}</span>
            </div>
            <div class="price">${formatRSD(p.price)}<span class="helper"> / ${p.period}</span></div>
          </div>

          <div class="plan-desc">${p.desc}</div>

          <ul class="plan-list">
            ${p.bullets.map((b) => `<li>${b}</li>`).join("")}
          </ul>

          <div class="plan-actions">
            <button class="btn ${isSelected ? "btn-ghost" : "btn-primary"}" data-action="pick-plan" data-id="${p.id}">
              ${isSelected ? "Izabrano" : "Izaberi plan"}
            </button>
            <a class="btn btn-ghost" href="checkout.html">Poruči</a>
          </div>
        </div>
      `;
    }).join("")
  );

  grid.onclick = (e) => {
    const btn = e.target.closest("button[data-action='pick-plan']");
    if (!btn) return;

    const id = btn.getAttribute("data-id");
    const p = PLANS.find((x) => x.id === id);
    if (!p) return;

    setCart({
      planId: p.id,
      planName: p.name,
      unitPrice: p.price,
      period: p.period,
      createdAt: new Date().toISOString(),
    });

    toast("Plan sačuvan.");
    renderPlansGrid(sel);
  };
}

/* =========================
   CUSTOMIZE PAGE (prefs)
   ========================= */
function initCustomizeForm() {
  const form = qs("#prefsForm");
  if (!form) return;

  const current = getPrefs();
  if (current) {
    if (form.diet) form.diet.value = current.diet || "standard";
    if (form.allergy) form.allergy.value = current.allergy || "";
    if (form.goal) form.goal.value = current.goal || "energija";
    if (form.note) form.note.value = current.note || "";
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const prefs = {
      diet: form.diet?.value || "standard",
      allergy: (form.allergy?.value || "").trim(),
      goal: form.goal?.value || "energija",
      note: (form.note?.value || "").trim(),
      savedAt: new Date().toISOString(),
    };

    setPrefs(prefs);
    toast("Preferencije sačuvane.");
  });
}

/* =========================
   CHECKOUT: SUMMARY + ORDER
   ========================= */
function renderCartSummary() {
  const host = qs("#cartSummary");
  if (!host) return;

  const cart = getCart();
  const prefs = getPrefs();

  if (!cart) {
    setHTML(
      host,
      `<div class="card">
        <h3>Nema izabranog plana</h3>
        <p class="helper">Izaberite plan da biste nastavili na porudžbinu.</p>
        <div class="meta" style="margin-top:12px;">
          <a class="btn btn-primary" href="plans.html">Izaberi plan</a>
        </div>
      </div>`
    );
    return;
  }

  const p = PLANS.find((x) => x.id === cart.planId) || null;
  const bullets = (p?.bullets || []).map((b) => `<li>${b}</li>`).join("");

  const prefsLine = prefs
    ? `${prefs.diet || "standard"}, cilj: ${prefs.goal || "energija"}${prefs.allergy ? `, alergije: ${prefs.allergy}` : ""}`
    : "nisu podešene";

  setHTML(
    host,
    `<div class="card summary-card">
      <div class="summary-top">
        <div class="summary-title">
          <h3>${cart.planName}</h3>
          <p class="summary-sub">${p?.desc || "Izabrani plan ishrane (MVP)."}</p>
          ${p?.tag ? `<span class="summary-badge">${p.tag}</span>` : ""}
        </div>

        <div class="summary-price">
          <strong>${formatRSD(cart.unitPrice)}</strong>
          <div class="helper">po ${cart.period}</div>
        </div>
      </div>

      <div class="divider"></div>

      <div class="summary-block">
        <div class="summary-block-title">Šta uključuje</div>
        ${
          bullets
            ? `<ul class="summary-list">${bullets}</ul>`
            : `<div class="helper">Detalji plana nisu dostupni u MVP-u.</div>`
        }
      </div>

      <div class="summary-block">
        <div class="summary-block-title">Preferencije</div>
        <div class="helper">${prefsLine}</div>
        ${
          prefs?.note
            ? `<div class="helper" style="margin-top:8px;"><b>Napomena:</b> ${prefs.note}</div>`
            : ""
        }
      </div>

      <div class="meta" style="margin-top:12px;">
        <a class="btn btn-ghost" href="plans.html">Promeni plan</a>
        <a class="btn btn-ghost" href="customize.html">Izmeni preferencije</a>
      </div>
    </div>`
  );
}

function initCheckout() {
  const form = qs("#checkoutForm");
  if (!form) return;

  renderCartSummary();

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const cart = getCart();
    if (!cart) {
      toast("Prvo izaberite plan.");
      return;
    }

    const prefs = getPrefs();

    const order = {
      id: uid("order"),
      createdAt: new Date().toISOString(),
      status: "novo",
      customer: {
        name: form.name.value.trim(),
        phone: form.phone.value.trim(),
        email: form.email.value.trim(),
      },
      delivery: {
        city: form.city.value.trim(),
        address: form.address.value.trim(),
        timeSlot: form.timeSlot.value,
        note: (form.note.value || "").trim(),
      },
      plan: {
        planId: cart.planId,
        planName: cart.planName,
        unitPrice: cart.unitPrice,
      },
      prefs: prefs || null,
      payment: form.payment.value,
    };

    addOrder(order);
    clearCart();

    toast("Porudžbina kreirana (LocalStorage).");
    setTimeout(() => {
      window.location.href = "admin.html";
    }, 350);
  });
}

/* =========================
   ADMIN: GUARD + LOGIN
   ========================= */
function guardAdminPage() {
  const file = (location.pathname.split("/").pop() || "").toLowerCase();
  if (file !== "admin.html") return;

  if (!isAdminLoggedIn()) {
    window.location.href = "admin-login.html";
  }
}

function initAdminLogin() {
  const form = qs("#adminLoginForm");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const u = (form.username.value || "").trim();
    const p = form.password.value || "";

    const res = adminLogin(u, p);
    if (!res || !res.ok) {
      toast(res?.error || "Login nije uspeo.");
      return;
    }

    toast("Ulogovani ste.");
    window.location.href = "admin.html";
  });
}

/* =========================
   ADMIN: TABS
   ========================= */
function initAdminTabs() {
  const tabsHost = qs(".tabs");
  if (!tabsHost) return;

  const btns = Array.from(document.querySelectorAll(".tab-btn"));
  const panels = Array.from(document.querySelectorAll(".tab-panel"));

  function refreshFor(tabId) {
    if (tabId === "tab-diagrams") {
      // render tek kad je panel vidljiv, da širina ne bude 0 (sprečava elipsu)
      requestAnimationFrame(() => {
        renderAdminDashboard();
      });
    } else if (tabId === "tab-orders") {
      renderOrdersTable();
    } else if (tabId === "tab-users") {
      renderAdminsTable();
    }
  }

  function activate(tabId) {
    btns.forEach((b) => {
      const active = b.getAttribute("data-tab") === tabId;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });

    panels.forEach((p) => {
      p.classList.toggle("is-active", p.id === tabId);
    });

    refreshFor(tabId);

    try {
      localStorage.setItem("nutribox_admin_tab", tabId);
    } catch {}
  }

  tabsHost.addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    activate(btn.getAttribute("data-tab"));
  });

  let saved = null;
  try {
    saved = localStorage.getItem("nutribox_admin_tab");
  } catch {}
  activate(saved || "tab-diagrams");
}

/* =========================
   ADMIN: ORDERS TABLE + ACTIONS
   ========================= */
function renderOrdersTable() {
  const body = qs("#ordersBody");
  if (!body) return;

  seedOrdersIfEmpty([
    {
      id: "order_demo_1",
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      status: "u pripremi",
      customer: { name: "Demo Korisnik", phone: "060123123", email: "demo@mail.com" },
      delivery: { city: "Beograd", address: "Knez Mihailova 12", timeSlot: "12:00-14:00", note: "" },
      plan: { planId: "standard", planName: "Standard Balance", unitPrice: 1590 },
      prefs: null,
      payment: "gotovina",
    },
  ]);

  const orders = getOrders();

  setHTML(
    body,
    orders
      .map(
        (o) => `
          <tr>
            <td>
              <b>${o.id}</b>
              <div class="helper">${new Date(o.createdAt).toLocaleString("sr-RS")}</div>
            </td>
            <td>${o.customer?.name ?? "-"}</td>
            <td>${o.plan?.planName ?? "-"}</td>
            <td>${o.delivery?.city ?? "-"}, ${o.delivery?.address ?? "-"}</td>
            <td>
              <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                <select class="select" data-action="status" data-id="${o.id}">
                  ${["novo", "u pripremi", "poslato", "isporučeno"]
                    .map((s) => `<option value="${s}" ${s === o.status ? "selected" : ""}>${s}</option>`)
                    .join("")}
                </select>
                <button class="btn btn-ghost" type="button" data-action="delete-order" data-id="${o.id}">
                  Obriši
                </button>
              </div>
            </td>
          </tr>
        `
      )
      .join("")
  );

  body.onchange = (e) => {
    const sel = e.target.closest("select[data-action='status']");
    if (!sel) return;

    const id = sel.getAttribute("data-id");
    const status = sel.value;

    updateOrderStatus(id, status);
    toast("Status ažuriran.");

    // osveži KPI/grafike ako su vidljivi
    requestAnimationFrame(() => renderAdminDashboard());
  };

  body.onclick = (e) => {
    const btn = e.target.closest("button[data-action='delete-order']");
    if (!btn) return;

    const id = btn.getAttribute("data-id");
    deleteOrder(id);
    toast("Porudžbina obrisana.");
    renderOrdersTable();

    requestAnimationFrame(() => renderAdminDashboard());
  };
}

function initAdminActions() {
  const btnLogout = qs("#btnLogout");
  const btnReset = qs("#btnReset");
  const btnResetAdmins = qs("#btnResetAdmins");
  const sessionPill = qs("#adminSessionPill");

  if (sessionPill) {
    const s = getSession();
    sessionPill.textContent = s ? `${s.name || s.username} • ${s.role}` : "Niste ulogovani";
  }

  if (btnLogout) {
    btnLogout.addEventListener("click", () => {
      adminLogout();
      toast("Izlogovani ste.");
      window.location.href = "admin-login.html";
    });
  }

  if (btnReset) {
    btnReset.addEventListener("click", () => {
      adminResetAll();
      toast("Podaci resetovani.");
      window.location.reload();
    });
  }

  if (btnResetAdmins) {
    btnResetAdmins.addEventListener("click", () => {
      adminResetAdmins();
      toast("Admin baza resetovana.");
      window.location.reload();
    });
  }
}

/* =========================
   ADMIN: MANAGE ADMINS (mini CRUD)
   ========================= */
function renderAdminsTable() {
  const body = qs("#adminsBody");
  if (!body) return;

  const admins = getAdmins();

  setHTML(
    body,
    admins
      .map(
        (a) => `
          <tr>
            <td><b>${a.username}</b><div class="helper">${a.name || ""}</div></td>
            <td>${a.role}</td>
            <td>
              <button class="btn btn-ghost" type="button" data-action="del-admin" data-id="${a.id}">
                Obriši
              </button>
            </td>
          </tr>
        `
      )
      .join("")
  );

  body.onclick = (e) => {
    const btn = e.target.closest("button[data-action='del-admin']");
    if (!btn) return;

    const id = btn.getAttribute("data-id");
    deleteAdminUser(id);
    toast("Admin obrisan.");
    renderAdminsTable();
  };
}

function initAdminCreateForm() {
  const form = qs("#adminCreateForm");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const payload = {
      id: uid("adm"),
      username: (form.username.value || "").trim(),
      password: form.password.value || "",
      name: (form.name.value || "").trim(),
      role: form.role.value,
    };

    const res = addAdminUser(payload);
    if (!res || !res.ok) {
      toast(res?.error || "Neuspešno.");
      return;
    }

    form.reset();
    toast("Admin dodat.");
    renderAdminsTable();
  });
}

/* =========================
   ADMIN: DASHBOARD (KPI + CHARTS)
   ========================= */
function renderAdminDashboard() {
  // crtaj samo kad je DIAGRAM tab aktivan (da canvas ima pravu širinu)
  const diagramsPanel = qs("#tab-diagrams");
  if (diagramsPanel && !diagramsPanel.classList.contains("is-active")) return;

  const statusCanvas = qs("#chartStatus");
  const plansCanvas = qs("#chartPlans");
  const timeCanvas = qs("#chartTime");

  if (!statusCanvas && !plansCanvas && !timeCanvas) return;

  const orders = getOrders();

  const byStatus = countBy(orders, (o) => o.status || "novo");
  const total = orders.length;
  const todayCount = orders.filter((o) => isToday(o.createdAt)).length;

  setText("#kpiTotal", total);
  setText("#kpiToday", `Danas: ${todayCount}`);
  setText("#kpiNew", byStatus["novo"] || 0);
  setText("#kpiPrep", byStatus["u pripremi"] || 0);
  setText("#kpiDone", byStatus["isporučeno"] || 0);

  // PIE: status
  if (statusCanvas) {
    const labels = ["novo", "u pripremi", "poslato", "isporučeno"];
    const values = labels.map((l) => byStatus[l] || 0);
    const colors = [
      "rgba(165,184,35,.95)",
      "rgba(0,79,72,.90)",
      "rgba(0,79,72,.55)",
      "rgba(165,184,35,.55)",
    ];

    const sSize = fitCanvas(statusCanvas, 260);
    drawPie(statusCanvas, sSize.w, sSize.h, labels, values, colors);
    renderLegend("#legendStatus", labels, values, colors);
  }

  // BAR: plans
  if (plansCanvas) {
    const byPlan = countBy(orders, (o) => o.plan?.planId || "unknown");
    const labels = PLANS.map((p) => p.name);
    const values = PLANS.map((p) => byPlan[p.id] || 0);

    const pSize = fitCanvas(plansCanvas, 260);
    drawBar(plansCanvas, pSize.w, pSize.h, labels, values);
  }

  // LINE: time last 14 days
  if (timeCanvas) {
    const series = lastNDaysSeries(orders, 14);
    const tSize = fitCanvas(timeCanvas, 260);
    drawLine(timeCanvas, tSize.w, tSize.h, series.labels, series.values);
  }
}

function setText(sel, value) {
  const el = qs(sel);
  if (el) el.textContent = String(value);
}

function isToday(iso) {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
}

function countBy(arr, fn) {
  const out = {};
  for (const x of arr) {
    const k = fn(x);
    out[k] = (out[k] || 0) + 1;
  }
  return out;
}

function lastNDaysSeries(orders, n) {
  const now = new Date();
  const days = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    d.setHours(0, 0, 0, 0);
    days.push(d);
  }

  const map = new Map();
  for (const d of days) map.set(d.toISOString().slice(0, 10), 0);

  for (const o of orders) {
    if (!o.createdAt) continue;
    const key = new Date(o.createdAt).toISOString().slice(0, 10);
    if (map.has(key)) map.set(key, map.get(key) + 1);
  }

  return {
    labels: Array.from(map.keys()).map((k) => k.slice(8, 10) + "." + k.slice(5, 7) + "."),
    values: Array.from(map.values()),
  };
}

/* =========================
   Canvas sizing (DPR safe)
   ========================= */
function fitCanvas(canvas, cssHeight) {
  const parent = canvas.parentElement;

  // Ako je panel sakriven, clientWidth može biti 0 -> fallback
  const parentW = parent ? parent.clientWidth : 0;
  const cssW = Math.max(320, Math.floor(parentW || canvas.clientWidth || 520));
  const cssH = Math.floor(cssHeight);

  const dpr = window.devicePixelRatio || 1;

  canvas.style.width = cssW + "px";
  canvas.style.height = cssH + "px";

  canvas.width = Math.floor(cssW * dpr);
  canvas.height = Math.floor(cssH * dpr);

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // crtaj u CSS px
  ctx.imageSmoothingEnabled = true;

  return { w: cssW, h: cssH };
}

/* =========================
   Canvas charts
   ========================= */
function clearCanvas(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
}

function drawPie(canvas, w, h, labels, values, colors) {
  const ctx = canvas.getContext("2d");
  clearCanvas(ctx, w, h);

  const total = values.reduce((a, b) => a + b, 0) || 1;
  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2);
  const r = Math.floor(Math.min(w, h) * 0.35);

  let start = -Math.PI / 2;

  values.forEach((v, i) => {
    const ang = (v / total) * Math.PI * 2;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, start + ang);
    ctx.closePath();
    ctx.fillStyle = colors[i] || "rgba(0,0,0,.2)";
    ctx.fill();

    ctx.strokeStyle = "rgba(253,254,235,.9)";
    ctx.lineWidth = 2;
    ctx.stroke();

    start += ang;
  });

  // rupa
  ctx.beginPath();
  ctx.arc(cx, cy, Math.floor(r * 0.58), 0, Math.PI * 2);
  ctx.fillStyle = "rgba(253,254,235,.92)";
  ctx.fill();

  // tekst u sredini
  const sum = values.reduce((a, b) => a + b, 0);
  ctx.fillStyle = "rgba(15,46,42,.88)";
  ctx.font = "900 18px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  ctx.fillText(String(sum), cx, cy + 6);

  ctx.font = "700 12px ui-sans-serif, system-ui";
  ctx.fillStyle = "rgba(72,103,99,.95)";
  ctx.fillText("porudžbina", cx, cy + 26);
}

function renderLegend(sel, labels, values, colors) {
  const host = qs(sel);
  if (!host) return;

  setHTML(
    host,
    labels.map((l, i) => {
      return `
        <div class="legend-item">
          <div class="legend-left">
            <span class="legend-dot" style="background:${colors[i]};"></span>
            <span class="legend-name">${l}</span>
          </div>
          <span class="legend-val">${values[i]}</span>
        </div>
      `;
    }).join("")
  );
}

function drawBar(canvas, w, h, labels, values) {
  const ctx = canvas.getContext("2d");
  clearCanvas(ctx, w, h);

  const pad = 28;
  const max = Math.max(1, ...values);
  const chartW = w - pad * 2;
  const chartH = h - pad * 2;

  // osa
  ctx.strokeStyle = "rgba(0,79,72,.18)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, pad);
  ctx.lineTo(pad, h - pad);
  ctx.lineTo(w - pad, h - pad);
  ctx.stroke();

  const n = values.length || 1;
  const gap = 12;
  const barW = Math.max(18, (chartW - gap * (n - 1)) / n);

  values.forEach((v, i) => {
    const x = pad + i * (barW + gap);
    const bh = (v / max) * (chartH - 18);
    const y = (h - pad) - bh;

    ctx.fillStyle = "rgba(0,79,72,.82)";
    ctx.fillRect(x, y, barW, bh);

    ctx.fillStyle = "rgba(165,184,35,.85)";
    ctx.fillRect(x, y, barW, 6);

    ctx.fillStyle = "rgba(15,46,42,.88)";
    ctx.font = "800 12px ui-sans-serif, system-ui";
    ctx.textAlign = "center";
    ctx.fillText(String(v), x + barW / 2, y - 6);

    const short = (labels[i] || "").split(" ")[0];
    ctx.fillStyle = "rgba(72,103,99,.95)";
    ctx.font = "700 11px ui-sans-serif, system-ui";
    ctx.fillText(short, x + barW / 2, h - pad + 16);
  });
}

function drawLine(canvas, w, h, labels, values) {
  const ctx = canvas.getContext("2d");
  clearCanvas(ctx, w, h);

  const pad = 28;
  const max = Math.max(1, ...values);
  const chartW = w - pad * 2;
  const chartH = h - pad * 2;

  // grid
  ctx.strokeStyle = "rgba(0,79,72,.10)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad + (chartH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
    ctx.stroke();
  }

  const n = values.length || 1;
  const dx = chartW / Math.max(1, n - 1);

  const pts = values.map((v, i) => {
    const x = pad + i * dx;
    const y = pad + (1 - v / max) * (chartH - 10);
    return { x, y, v };
  });

  // fill area
  ctx.beginPath();
  ctx.moveTo(pts[0].x, h - pad);
  pts.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length - 1].x, h - pad);
  ctx.closePath();
  ctx.fillStyle = "rgba(165,184,35,.16)";
  ctx.fill();

  // line
  ctx.beginPath();
  pts.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.strokeStyle = "rgba(0,79,72,.85)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // points
  pts.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,79,72,.95)";
    ctx.fill();
  });

  // x labels
  ctx.fillStyle = "rgba(72,103,99,.95)";
  ctx.font = "700 10px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  labels.forEach((lab, i) => {
    if (i % 2 !== 0) return;
    const x = pad + i * dx;
    ctx.fillText(lab, x, h - pad + 14);
  });
}

/* =========================
   BOOT
   ========================= */
document.addEventListener("DOMContentLoaded", () => {
  guardAdminPage();
  initNavActive();

  // public pages
  renderPlansGrid("#plansGrid");
  initCustomizeForm();
  renderCartSummary();
  initCheckout();

  // admin pages
  initAdminLogin();
  initAdminActions();
  initAdminTabs();
  initAdminCreateForm();

  // inicijalni render (ako si na adminu)
  renderOrdersTable();
  renderAdminsTable();
  requestAnimationFrame(() => renderAdminDashboard());

  window.addEventListener("resize", () => {
    requestAnimationFrame(() => renderAdminDashboard());
  });
});