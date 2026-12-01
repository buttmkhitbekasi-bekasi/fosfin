// ====== KONFIGURASI SUPABASE ======
const SB_URL = "https://fuwnknjhgbbpdooiqsyv.supabase.co";
const SB_KEY = "sb_publishable_hHUuVoFgBmQuSSuub0ZQlg_gsnL2kPE";
const sb = supabase.createClient(SB_URL, SB_KEY);

const DOSES = [2, 3, 4], POS = ["atas", "tengah", "bawah"], K = 719;
const COLORS = {2: "#16a34a", 3: "#2563eb", 4: "#9333ea"};
let sess = null, rows = [], chart = null, curHour = null;

const $ = id => document.getElementById(id);
const hours = () => Array.from({length: sess.duration_days * 2 + 1}, (_, i) => i * 12);
const get = (d, h) => rows.find(r => r.dose === d && r.hour_mark === h);
const r2 = (v, n = 2) => v == null ? null : Math.round(v * 10 ** n) / 10 ** n;
const fmt = v => v == null ? "-" : v.toLocaleString("id-ID");
const toast = m => { const t = $("toast"); t.textContent = m; t.classList.remove("hidden"); setTimeout(() => t.classList.add("hidden"), 2800); };
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toLocal = iso => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
