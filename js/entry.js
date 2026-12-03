const VKEYS = ["atas_ppm", "atas_gr", "tengah_ppm", "tengah_gr", "bawah_ppm", "bawah_gr", "temp_in", "temp_out", "rh_in", "rh_out"];
function cardHtml(d) {
  const h = curHour, old = get(d, h), r = old || {}, unit = r.input_unit || "ppm";
  const inp = (id, label, v) => `<label class="text-xs">${label}<input id="${id}-${d}" type="number" inputmode="decimal" step="any" min="0" value="${v ?? ""}" class="w-full border rounded p-1.5"></label>`;
  const tag = r._pending ? '<span class="text-[11px] text-amber-700">⏳ di perangkat, menunggu kirim</span>' : old ? '<span class="text-[11px] text-emerald-700">✔ sudah tersimpan</span>' : "";
  return `<div id="card-${d}" class="bg-white rounded-xl border p-4 space-y-3" style="border-top:4px solid ${COLORS[d]}">
    <div class="flex justify-between"><div><b>Dosis ${d} gr/m³</b>${gasTxt(d)}</div>${tag}</div>
    <label class="text-xs block">Jam monitoring<input id="at-${d}" type="datetime-local" value="${r.measured_at ? toLocal(r.measured_at) : ""}" class="w-full border rounded p-1.5"></label>
    <label class="text-xs block">Satuan pencatatan<select id="un-${d}" onchange="unitChanged(${d})" class="w-full border rounded p-1.5"><option value="ppm" ${unit === "ppm" ? "selected" : ""}>ppm</option><option value="gr_m3" ${unit === "gr_m3" ? "selected" : ""}>gr/m³</option></select></label>
    <div class="grid grid-cols-3 gap-2">${POS.map(p => inp(p, p[0].toUpperCase() + p.slice(1), r[`${p}_${unit === "ppm" ? "ppm" : "gr"}`])).join("")}</div>
    <div class="grid grid-cols-2 gap-2">${inp("ti", "Suhu dalam °C", r.temp_in)}${inp("to", "Suhu luar °C", r.temp_out)}${inp("ri", "RH dalam %", r.rh_in)}${inp("ro", "RH luar %", r.rh_out)}</div>
    ${old ? `<label class="text-xs block">Alasan koreksi (wajib bila mengubah data)<input id="why-${d}" class="w-full border rounded p-1.5" placeholder="mis. salah ketik angka posisi atas"></label>` : ""}
    <div id="err-${d}" class="hidden text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2"></div>
    <button onclick="saveDose(${d})" class="w-full bg-emerald-600 text-white rounded p-2 font-semibold">${old ? "Simpan Koreksi" : "Simpan"} Dosis ${d}</button></div>`;
}
function renderForm() { $("doseCards").innerHTML = DOSES.map(d => cardHtml(d)).join(""); }
function refreshCard(d) { const e = $("card-" + d); if (e) e.outerHTML = cardHtml(d); }
function unitChanged(d) { // ganti satuan: isi ulang dari data tersimpan (satuan yang sama) atau kosongkan, agar angka tidak tertukar satuan
  const u = $("un-" + d).value, r = get(d, curHour) || {};
  POS.forEach(p => { $(`${p}-${d}`).value = r[`${p}_${u === "ppm" ? "ppm" : "gr"}`] ?? ""; });
}

function validate(d, h, rec, unit, vals) {
  const E = [], W = [], H = hours(), i = H.indexOf(h);
  const at = new Date(rec.measured_at).getTime();
  if (isNaN(at)) E.push("Jam monitoring tidak valid");
  else {
    if (at > Date.now() + 5 * 60000) E.push("Jam monitoring berada di masa depan");
    if (sess.start_date && at < new Date(sess.start_date + "T00:00:00").getTime()) E.push("Jam monitoring lebih awal dari tanggal mulai sesi");
    const prev = H.slice(0, i).reverse().map(x => get(d, x)).find(Boolean), next = H.slice(i + 1).map(x => get(d, x)).find(Boolean);
    if (prev?.measured_at && at <= new Date(prev.measured_at).getTime()) E.push(`Jam monitoring harus setelah jam ke-${prev.hour_mark} (${new Date(prev.measured_at).toLocaleString("id-ID")})`);
    if (next?.measured_at && at >= new Date(next.measured_at).getTime()) E.push(`Jam monitoring harus sebelum jam ke-${next.hour_mark}`);
    const t0 = get(d, 0);
    if (h > 0 && t0?.measured_at) { const df = Math.abs(at - (new Date(t0.measured_at).getTime() + h * 3600000)) / 3600000; if (df > 3) W.push(`Jam monitoring menyimpang ${df.toFixed(1)} jam dari jadwal (T0 + ${h} jam)`); }
    if (i > 0 && !get(d, H[i - 1])) W.push(`Pengamatan jam ke-${H[i - 1]} untuk dosis ini belum diinput`);
  }
  const lim = unit === "ppm" ? d * K : d, uL = unit === "ppm" ? "ppm" : "gr/m³";
  vals.forEach(([p, v]) => {
    if (isNaN(v) || v < 0) E.push(`Nilai posisi ${p} kosong/tidak valid`);
    else if (v > lim * 2) E.push(`Posisi ${p}: ${v} ${uL} terlalu besar untuk dosis ${d} gr/m³ (maks. wajar ${r2(lim * 2, 1)} ${uL}). Cek satuan atau salah ketik.`);
    else if (v > lim * 1.2) W.push(`Posisi ${p}: ${v} ${uL} melebihi 120% dosis teoritis`);
    else if (unit === "ppm" && h > 0 && v > 0 && v < 10) W.push(`Posisi ${p}: ${v} ppm sangat kecil — seharusnya gr/m³?`);
  });
  const ok = vals.map(x => x[1]).filter(v => !isNaN(v) && v >= 0);
  if (ok.length === 3) {
    const mean = ok.reduce((a, b) => a + b) / 3, ppm = unit === "ppm" ? mean : mean * K;
    if (h >= 24 && mean > 0 && (Math.max(...ok) - Math.min(...ok)) / mean > 0.5) W.push("Selisih antar posisi lebih dari 50% rerata");
    const iv = sess.interval_hours || 12, pa = avg(d, h - iv, "ppm");
    if (pa && h >= 36) { const c = (ppm - pa) / pa; if (c < -0.15) W.push(`Rerata turun ${Math.round(-c * 100)}% dari jam ke-${h - iv}`); if (c > 0.15) W.push(`Rerata naik ${Math.round(c * 100)}% dari jam ke-${h - iv}`); }
  }
  const rng = (v, lo, hi, n, wl, wh) => { if (v == null) return; if (v < lo || v > hi) E.push(`${n} ${v} di luar batas (${lo}–${hi})`); else if (v < wl || v > wh) W.push(`${n} ${v} tidak lazim (biasanya ${wl}–${wh})`); };
  rng(rec.temp_in, 0, 60, "Suhu dalam", 18, 38); rng(rec.temp_out, 0, 60, "Suhu luar", 18, 38);
  rng(rec.rh_in, 0, 100, "RH dalam", 30, 100); rng(rec.rh_out, 0, 100, "RH luar", 30, 100);
  if (rec.temp_in != null && rec.temp_out != null && Math.abs(rec.temp_in - rec.temp_out) > 10) W.push("Beda suhu dalam–luar lebih dari 10 °C");
  if ([rec.temp_in, rec.temp_out, rec.rh_in, rec.rh_out].some(v => v == null)) W.push("Suhu/RH belum lengkap");
  return { E, W };
}

async function persist(rec) {
  if (navigator.onLine && sbReady()) {
    try {
      const { error } = await sb.from("dose_readings").upsert(rec, { onConflict: "session_id,dose,hour_mark" });
      if (!error) return { status: "ok" };
      if (!isNetErr(error)) return { status: "error", msg: error.message };
    } catch (e) { /* jaringan putus → antrean */ }
  }
  enqueue(rec); return { status: "queued" };
}

async function saveDose(d) {
  if (!sess.id) return toast("Data dari file hanya untuk tampilan. Pilih sesi Supabase untuk input.");
  const h = curHour, unit = $("un-" + d).value, at = $("at-" + d).value, box = $("err-" + d);
  const showErr = L => { box.innerHTML = L.map(x => "• " + esc(x)).join("<br>"); box.classList.toggle("hidden", !L.length); };
  const operator = $("operator").value.trim(), pre = [];
  if (!operator) pre.push("Isi Nama petugas (di bagian atas form)");
  if (!at) pre.push("Isi jam monitoring");
  if (pre.length) return showErr(pre);
  const vals = POS.map(p => [p, parseFloat($(`${p}-${d}`).value)]);
  const rec = { session_id: sess.id, dose: d, hour_mark: h, input_unit: unit, measured_at: new Date(at).toISOString() };
  vals.forEach(([p, v]) => {
    if (isNaN(v)) { rec[`${p}_ppm`] = null; rec[`${p}_gr`] = null; return; }
    if (unit === "ppm") { rec[`${p}_ppm`] = r2(v); rec[`${p}_gr`] = null; }   // ppm tidak dikonversi ke gr/m3
    else { rec[`${p}_gr`] = r2(v, 4); rec[`${p}_ppm`] = r2(v * K); }           // gr/m3 wajib dikonversi ke ppm (x 719)
  });
  for (const [k, id] of [["temp_in", "ti"], ["temp_out", "to"], ["rh_in", "ri"], ["rh_out", "ro"]]) {
    const v = $(`${id}-${d}`).value; rec[k] = v === "" ? null : +v;
  }
  const { E, W } = validate(d, h, rec, unit, vals);
  if (E.length) return showErr(E);
  showErr([]);
  const old = get(d, h); let reason = "";
  if (old) {
    const same = VKEYS.every(k => (old[k] ?? null) === (rec[k] ?? null)) && old.input_unit === rec.input_unit && new Date(old.measured_at).getTime() === new Date(rec.measured_at).getTime();
    if (same) return toast("Tidak ada perubahan untuk disimpan");
    reason = ($("why-" + d)?.value || "").trim();
    if (reason.length < 5) return showErr(["Isi alasan koreksi (minimal 5 karakter)"]);
  }
  if (W.length && !confirm("Periksa kembali:\n\n• " + W.join("\n• ") + "\n\nTetap simpan?")) return;
  rec.last_editor = operator; rec.last_reason = reason || null; rec.updated_at = new Date().toISOString();
  const out = await persist(rec), lb = h === 0 ? "T0" : h + " jam";
  if (out.status === "error") return showErr(["Gagal simpan: " + out.msg]);
  if (out.status === "ok") { toast(`Dosis ${d} (${lb}) tersimpan`); await loadRows(true); }
  else { toast(`Dosis ${d} (${lb}) disimpan di perangkat, dikirim otomatis saat online`); overlayQueue(); renderAll({ keepForm: true }); }
  refreshCard(d);   // titik pengamatan tetap; kartu dosis lain tidak ikut dikosongkan
}
