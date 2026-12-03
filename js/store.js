// ====== SESI ======
function sbReady() {
  if (SB_URL.includes("YOUR-PROJECT") || SB_KEY.includes("YOUR-ANON")) { toast("Isi SB_URL dan SB_KEY di index.html terlebih dahulu"); return false; }
  return true;
}
const errMsg = e => /Failed to fetch/i.test(e.message)
  ? "Gagal terhubung ke Supabase. Periksa SB_URL/SB_KEY, internet, status proyek (tidak paused), atau matikan ad-blocker."
  : /interval_hours|jenis_uji|dim_p|dim_l|dim_t|tutup|vol_komoditas/.test(e.message) ? "Kolom baru belum ada: jalankan schema_update.sql di Supabase terlebih dahulu." : "Gagal: " + e.message;
// ====== OFFLINE: antrean & cache di perangkat ======
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const isNetErr = e => !navigator.onLine || /Failed to fetch|NetworkError|Load failed/i.test(e?.message || "");
const getQueue = () => LS.get("fumi_queue", []);
const sameKey = (a, b) => a.session_id === b.session_id && a.dose === b.dose && a.hour_mark === b.hour_mark;
function updateNet() {
  const q = getQueue().length, on = navigator.onLine;
  $("netBadge").innerHTML = `<span class="inline-block w-2 h-2 rounded-full ${on ? "bg-emerald-400" : "bg-red-400"}"></span> ${on ? "Online" : "Offline"}`;
  const b = $("btnSync"); b.classList.toggle("hidden", !q); b.textContent = `⏳ ${q} data belum terkirim — Kirim`;
}
function enqueue(rec) { LS.set("fumi_queue", [...getQueue().filter(x => !sameKey(x, rec)), rec]); updateNet(); }
function overlayQueue() { // data antrean ditampilkan di atas data server
  getQueue().filter(q => q.session_id === sess.id).forEach(q => {
    const x = { ...q, _pending: true }, i = rows.findIndex(r => sameKey(r, q));
    if (i >= 0) rows[i] = x; else rows.push(x);
  });
}
let syncing = false;
async function syncQueue(manual) {
  if (syncing || !navigator.onLine || !sbReady()) return;
  const q = getQueue(); if (!q.length) return;
  syncing = true; let ok = 0;
  for (const rec of q) {
    const { error } = await sb.from("dose_readings").upsert(rec, { onConflict: "session_id,dose,hour_mark" });
    if (error && isNetErr(error)) break;
    if (error) { toast(`Data dosis ${rec.dose} jam ${rec.hour_mark} ditolak server: ${error.message}. Input ulang data ini.`); LS.set("fumi_failed", [...LS.get("fumi_failed", []), { rec, msg: error.message }]); }
    else ok++;
    LS.set("fumi_queue", getQueue().filter(x => !(sameKey(x, rec) && x.updated_at === rec.updated_at)));
  }
  syncing = false; updateNet();
  if (ok) { toast(`${ok} data offline terkirim`); if (sess?.id) { await loadRows(true); DOSES.forEach(refreshCard); } }
}
window.addEventListener("online", () => { updateNet(); syncQueue(); });
window.addEventListener("offline", updateNet);
setInterval(() => syncQueue(), 30000);

async function loadSessions(selectId) {
  if (!sbReady()) return;
  const cache = LS.get("fumi_cache", { sessions: [], rows: {} });
  let data; const res = await sb.from("sessions").select("*").order("created_at", { ascending: false });
  if (res.error) {
    if (!isNetErr(res.error) || !cache.sessions.length) return toast(errMsg(res.error));
    data = cache.sessions; toast("Mode offline: memakai data tersimpan di perangkat");
  } else { data = res.data; cache.sessions = data; LS.set("fumi_cache", cache); }
  $("sessSel").innerHTML = data.map(s => `<option value="${s.id}">${s.start_date} · ${s.duration_days} hari${s.interval_hours === 24 ? " · per 24 j" : ""}${s.jenis_uji === "lapang" ? " · Lapang" : ""} · ${s.title.slice(0, 24)}</option>`).join("");
  if (!data.length) { sess = null; rows = []; renderAll(); return; }
  const pick = data.find(s => s.id === selectId) || data.find(s => s.id === cache.active) || data[0];
  $("sessSel").value = pick.id; sess = pick; curHour = null; await loadRows();
}
$("sessSel").onchange = async e => {
  $("srcBanner").classList.add("hidden"); curHour = null;
  const { data, error } = await sb.from("sessions").select("*").eq("id", e.target.value).single();
  sess = error ? LS.get("fumi_cache", { sessions: [] }).sessions.find(s => s.id === e.target.value) : data;
  if (sess) await loadRows();
};
async function newSession() {
  if (!sbReady()) return;
  if (!navigator.onLine) return toast("Membuat sesi baru membutuhkan koneksi internet");
  if ($("btnNew").disabled) return toast("Selesaikan dulu pengamatan jam tertinggi di sesi aktif");
  const room = readRoomForm(); if (!room) return;
  if (!$("mDate").value) return toast("Pilih tanggal mulai dulu");
  const { data, error } = await sb.from("sessions").insert({
    title: $("mTitle").value.trim() || "MONITORING KONSENTRASI GAS FUMIGASI",
    subtitle: $("mSub").value.trim(), start_date: $("mDate").value, duration_days: +$("mDur").value, ...(+$("mInt").value === 24 ? { interval_hours: 24 } : {}), ...room
  }).select().single();
  if (error) return toast(errMsg(error));
  toast("Sesi dibuat"); loadSessions(data.id);
}
async function loadRows(keepForm) {
  const { data, error } = await sb.from("dose_readings").select("*").eq("session_id", sess.id);
  const c = LS.get("fumi_cache", { sessions: [], rows: {} });
  if (error) {
    if (!isNetErr(error) || !c.rows[sess.id]) return toast("Gagal memuat data: " + error.message);
    rows = c.rows[sess.id]; toast("Mode offline: data dari perangkat");
  } else { rows = data; c.rows[sess.id] = data; c.active = sess.id; LS.set("fumi_cache", c); }
  overlayQueue(); renderAll({ keepForm });
}
