// ====== RUANG FUMIGASI (chamber / sheet tertutup) ======
const REF_ROOM = { p: 1, l: 1, t: 2, tutup: "chamber" };   // semua uji terap memakai chamber 1 × 1 × 2 m (ruang acuan)
const roomVolume = (p, l, t) => (p > 0 && l > 0 && t > 0) ? p * l * t : null;                       // m³
const roomArea = (p, l, t) => (p > 0 && l > 0 && t > 0) ? 2 * (p * l + p * t + l * t) : null;      // m²
const roomSV = (p, l, t) => { const v = roomVolume(p, l, t); return v ? roomArea(p, l, t) / v : null; };   // luas permukaan ÷ volume, per m
const gasNeed = (dose, vol) => vol ? dose * vol : null;     // gram PH₃ = dosis (gr/m³) × volume ruang (m³)

function roomOf(s) { // sesi lama / hasil impor tanpa data ruang dianggap uji terap di chamber acuan
  const jenis = s?.jenis_uji || "terap", dflt = jenis === "terap";
  return { jenis, p: Number(s?.dim_p ?? (dflt ? REF_ROOM.p : NaN)), l: Number(s?.dim_l ?? (dflt ? REF_ROOM.l : NaN)), t: Number(s?.dim_t ?? (dflt ? REF_ROOM.t : NaN)),
    tutup: s?.tutup || (dflt ? "chamber" : "sheet"), kom: Number(s?.vol_komoditas || 0) };
}
const roomMatchesRef = r => r.p === REF_ROOM.p && r.l === REF_ROOM.l && r.t === REF_ROOM.t && r.tutup === REF_ROOM.tutup;
const roomIndicative = () => !!sess && !roomMatchesRef(roomOf(sess));   // acuan retensi/k berasal dari chamber 1×1×2 m

function roomSummary(r) {
  const v = roomVolume(r.p, r.l, r.t); if (!v) return "Ukuran ruang belum diisi";
  const n = x => +x.toFixed(2);
  return `Ruang ${n(r.p)}×${n(r.l)}×${n(r.t)} m (${r.tutup === "sheet" ? "sheet tertutup" : "chamber"}) · ${n(v)} m³ · S/V ${n(roomSV(r.p, r.l, r.t))} /m` +
    (r.kom > 0 ? ` · komoditas ${n(r.kom)} m³` : "") + ` · kebutuhan gas: ${DOSES.map(d => `${d} gr/m³ = ${n(gasNeed(d, v))} g`).join(" · ")}`;
}
const gasTxt = d => { const r = roomOf(sess), g = gasNeed(d, roomVolume(r.p, r.l, r.t)); return g ? ` <span class="text-[11px] text-slate-500">· ${+g.toFixed(2)} g PH₃</span>` : ""; };
const roomTag = s => { const r = roomOf(s); return roomVolume(r.p, r.l, r.t) ? ` | Jenis: ${r.jenis} | Ruang: ${r.p}x${r.l}x${r.t} m (${r.tutup}) | Komoditas ${r.kom} m3` : ""; };
function roomFromTag(info) { // baca kembali data ruang dari sel keterangan file Excel hasil ekspor
  const m = info.match(/Jenis:\s*(terap|lapang)\s*\|\s*Ruang:\s*([\d.]+)x([\d.]+)x([\d.]+) m \((chamber|sheet)\)\s*\|\s*Komoditas\s*([\d.]+)/);
  return m ? { jenis_uji: m[1], dim_p: +m[2], dim_l: +m[3], dim_t: +m[4], tutup: m[5], vol_komoditas: +m[6] } : {};
}
function roomPanel() {
  const r = roomOf(sess);
  return `<div class="bg-slate-50 rounded p-2 text-xs"><b>Ruang &amp; penyegelan</b><br>${roomSummary(r)}
    <div class="text-[11px] text-slate-500 mt-1">S/V = luas permukaan ÷ volume. Ruang lebih besar umumnya punya S/V lebih kecil, tetapi sheet bocor di sambungan, tepi, dan lantai, dan bahannya berbeda dari chamber. Karena itu k tidak dikoreksi otomatis; ${roomIndicative() ? "status di sesi ini bersifat <b>indikatif</b> terhadap acuan chamber 1×1×2 m." : "ruang sesi ini sama dengan ruang acuan."}</div></div>`;
}
function kSVline(L) { // indikator kasar saja, tidak dipakai untuk menilai status
  const r = roomOf(sess), sv = roomSV(r.p, r.l, r.t); if (!sv) return "";
  return `<div class="text-[11px] text-slate-500 text-center">Indikator kasar k ÷ (S/V) = ${(L.ke / sv).toFixed(5)} · acuan ${(K_REF / roomSV(REF_ROOM.p, REF_ROOM.l, REF_ROOM.t)).toFixed(5)}</div>`;
}

// ====== FORM SESI: jenis uji & ukuran ruang ======
function onJenisChange() {
  const lap = $("mJenis").value === "lapang";
  ["mP", "mL", "mT"].forEach((id, i) => { const e = $(id); e.readOnly = !lap; e.classList.toggle("bg-slate-50", !lap); e.value = lap ? "" : [REF_ROOM.p, REF_ROOM.l, REF_ROOM.t][i]; });
  $("mTutup").value = lap ? "sheet" : "chamber"; $("mTutup").disabled = !lap;
  $("mInt").value = lap ? "24" : "12"; if (lap) $("mDur").value = "3";   // uji lapang: T0, 24, 48, 72
  updateRoomInfo();
}
function updateRoomInfo() {
  const r = { p: +$("mP").value, l: +$("mL").value, t: +$("mT").value, tutup: $("mTutup").value, kom: +$("mKom").value || 0 };
  $("mInfo").textContent = roomVolume(r.p, r.l, r.t) ? roomSummary(r) : "Isi panjang, lebar, dan tinggi ruang (m) untuk melihat volume dan kebutuhan gas.";
}
function readRoomForm() {
  const jenis = $("mJenis").value, p = +$("mP").value, l = +$("mL").value, t = +$("mT").value, kom = +$("mKom").value || 0;
  if (!roomVolume(p, l, t)) { toast("Isi panjang, lebar, dan tinggi ruang (m)"); return null; }
  if ([p, l, t].some(x => x < 0.5 || x > 50)) { toast("Ukuran ruang di luar batas wajar (0,5–50 m per sisi)"); return null; }
  if (kom < 0 || kom >= roomVolume(p, l, t)) { toast("Volume komoditas harus ≥ 0 dan lebih kecil dari volume ruang"); return null; }
  return { jenis_uji: jenis, dim_p: p, dim_l: l, dim_t: t, tutup: $("mTutup").value, vol_komoditas: kom };
}
if (typeof module !== "undefined") module.exports = { roomVolume, roomArea, roomSV, gasNeed, REF_ROOM };
