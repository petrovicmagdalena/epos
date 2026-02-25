const LS_KEYS = {
  cart: "nutribox_cart",
  prefs: "nutribox_prefs",
  orders: "nutribox_orders",
  admins: "nutribox_admins",
  session: "nutribox_session",
};

function safeJsonParse(str, fallback) {
  try {
    if (!str) return fallback;
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

export function load(key, fallback) {
  return safeJsonParse(localStorage.getItem(key), fallback);
}

export function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* =========================
   CART / PREFS
   ========================= */

export function getCart() {
  return load(LS_KEYS.cart, null);
}

export function setCart(cart) {
  save(LS_KEYS.cart, cart);
}

export function clearCart() {
  localStorage.removeItem(LS_KEYS.cart);
}

export function getPrefs() {
  return load(LS_KEYS.prefs, null);
}

export function setPrefs(prefs) {
  save(LS_KEYS.prefs, prefs);
}

/* =========================
   ORDERS
   ========================= */

export function getOrders() {
  return load(LS_KEYS.orders, []);
}

export function addOrder(order) {
  const orders = getOrders();
  orders.unshift(order);
  save(LS_KEYS.orders, orders);
  return orders;
}

export function updateOrderStatus(orderId, status) {
  const orders = getOrders();
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx >= 0) {
    orders[idx].status = status;
    save(LS_KEYS.orders, orders);
  }
  return orders;
}

export function deleteOrder(orderId) {
  const orders = getOrders().filter((o) => o.id !== orderId);
  save(LS_KEYS.orders, orders);
  return orders;
}

export function seedOrdersIfEmpty(seedOrders = []) {
  const orders = getOrders();
  if (orders.length === 0 && seedOrders.length > 0) {
    save(LS_KEYS.orders, seedOrders);
  }
}

/* =========================
   ADMINS "MINI BAZA" + SESSION
   ========================= */

function defaultAdmins() {
  return [
    { id: "adm_1", username: "admin",  password: "admin123",  name: "Admin 1", role: "admin" },
    { id: "adm_2", username: "sanja",  password: "sanja123",  name: "Sanja",   role: "admin" },
    { id: "adm_3", username: "moder",  password: "moder123",  name: "Moderator", role: "moderator" },
  ];
}

export function seedAdminsIfEmpty() {
  const admins = load(LS_KEYS.admins, null);
  if (!admins || !Array.isArray(admins) || admins.length === 0) {
    save(LS_KEYS.admins, defaultAdmins());
  }
}

export function getAdmins() {
  seedAdminsIfEmpty();
  return load(LS_KEYS.admins, []);
}

export function addAdminUser(adminUser) {
  const admins = getAdmins();

  const username = String(adminUser.username || "").trim().toLowerCase();
  if (!username) return { ok: false, error: "Nedostaje username." };

  const exists = admins.some((a) => (a.username || "").toLowerCase() === username);
  if (exists) return { ok: false, error: "Username već postoji." };

  const newUser = {
    id: adminUser.id,
    username,
    password: String(adminUser.password || ""),
    name: String(adminUser.name || ""),
    role: adminUser.role === "moderator" ? "moderator" : "admin",
  };

  admins.unshift(newUser);
  save(LS_KEYS.admins, admins);
  return { ok: true };
}

export function deleteAdminUser(id) {
  const admins = getAdmins().filter((a) => a.id !== id);
  save(LS_KEYS.admins, admins);
  return admins;
}

export function getSession() {
  return load(LS_KEYS.session, null);
}

export function isAdminLoggedIn() {
  const s = getSession();
  return !!(s && s.username);
}

export function adminLogin(username, password) {
  seedAdminsIfEmpty();

  const u = String(username || "").trim().toLowerCase();
  const p = String(password || "").trim();

  const admins = getAdmins();
  const user = admins.find((a) => (a.username || "").toLowerCase() === u);

  if (!user) return { ok: false, error: "Korisnik ne postoji." };
  if (user.password !== p) return { ok: false, error: "Pogrešna lozinka." };

  save(LS_KEYS.session, {
    username: user.username,
    name: user.name,
    role: user.role,
    loginAt: new Date().toISOString(),
  });

  return { ok: true };
}

export function adminLogout() {
  localStorage.removeItem(LS_KEYS.session);
}

export function adminResetAll() {
  localStorage.removeItem(LS_KEYS.cart);
  localStorage.removeItem(LS_KEYS.prefs);
  localStorage.removeItem(LS_KEYS.orders);
}

export function adminResetAdmins() {
  localStorage.removeItem(LS_KEYS.admins);
  localStorage.removeItem(LS_KEYS.session);
  seedAdminsIfEmpty();
}