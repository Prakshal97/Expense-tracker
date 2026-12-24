export function money(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  const neg = v < 0;
  const abs = Math.abs(v);
  const s = abs.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  return (neg ? "\u2212" : "") + "\u20B9" + s;
}

export function shortMoney(n) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  if (abs >= 10000000) return (v / 10000000).toFixed(1).replace(/\.0$/, "") + "Cr";
  if (abs >= 100000) return (v / 100000).toFixed(1).replace(/\.0$/, "") + "L";
  if (abs >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return money(v);
}

export function fmtDate(iso, opts) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d)) return iso;
  return d.toLocaleDateString("en-IN", opts || { day: "2-digit", month: "short", year: "numeric" });
}

export function initials(name = "?") {
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export const AVATAR_COLORS = [
  "#0f9d6e",
  "#b4790f",
  "#5a6ba8",
  "#b3372c",
  "#7a4fa0",
  "#2e7d4f",
  "#b85c2e",
  "#2e7fa8",
];

export function avatarColor(idx) {
  return AVATAR_COLORS[(idx || 0) % AVATAR_COLORS.length];
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
