export function qs(sel, root = document) {
  return root.querySelector(sel);
}

export function qsa(sel, root = document) {
  return Array.from(root.querySelectorAll(sel));
}

export function setHTML(el, html) {
  if (!el) return;
  el.innerHTML = html;
}

export function toast(message) {
  const text = String(message || "");

  let host = document.getElementById("nb_toast_host");
  if (!host) {
    host = document.createElement("div");
    host.id = "nb_toast_host";
    host.style.position = "fixed";
    host.style.right = "18px";
    host.style.bottom = "18px";
    host.style.zIndex = "9999";
    host.style.display = "grid";
    host.style.gap = "10px";
    document.body.appendChild(host);
  }

  const t = document.createElement("div");
  t.textContent = text;
  t.style.padding = "12px 14px";
  t.style.borderRadius = "16px";
  t.style.border = "1px solid rgba(0,79,72,.18)";
  t.style.background = "rgba(255,255,255,.86)";
  t.style.boxShadow = "0 12px 30px rgba(0,0,0,.12)";
  t.style.color = "rgba(15,46,42,.92)";
  t.style.fontWeight = "700";
  t.style.maxWidth = "340px";
  t.style.backdropFilter = "blur(10px)";
  t.style.opacity = "0";
  t.style.transform = "translateY(8px)";
  t.style.transition = "opacity .18s ease, transform .18s ease";

  host.appendChild(t);

  requestAnimationFrame(() => {
    t.style.opacity = "1";
    t.style.transform = "translateY(0)";
  });

  setTimeout(() => {
    t.style.opacity = "0";
    t.style.transform = "translateY(8px)";
    setTimeout(() => t.remove(), 220);
  }, 2200);
}