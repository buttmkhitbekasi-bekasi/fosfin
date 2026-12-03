function exportXlsx() {
  if (!sess) return;
  const H = hours(), wb = XLSX.utils.book_new();
  const m = [[sess.title], [sess.subtitle], ["Mulai " + sess.start_date + ", " + sess.duration_days + " hari" + roomTag(sess)], ["Dosis", "Posisi", "Satuan", ...H.map(x => x === 0 ? "T0" : x)]];
  DOSES.forEach(d => POS.forEach(p => ["gr", "ppm"].forEach(u => m.push([d + " gr/m3", p, u === "gr" ? "gr/m3" : "ppm", ...H.map(x => { const r = get(d, x); return (u === "gr" && r?.input_unit !== "gr_m3") ? "" : (r?.[`${p}_${u}`] ?? ""); })]))));
  DOSES.forEach(d => [["Suhu dalam", "temp_in"], ["Suhu luar", "temp_out"], ["RH dalam", "rh_in"], ["RH luar", "rh_out"]].forEach(([l, k]) => m.push([d + " gr/m3", l, "", ...H.map(x => get(d, x)?.[k] ?? "")])));
  DOSES.forEach(d => m.push([d + " gr/m3", "Jam monitoring", "", ...H.map(x => { const r = get(d, x); return r && r.measured_at ? toLocal(r.measured_at).replace("T", " ") : ""; })]));
  const c = [["Jam", ...DOSES.map(d => d + " gr/m3 (ppm)")], ...H.map(x => [x, ...DOSES.map(d => r2(avg(d, x, "ppm")) ?? "")]), ["CT (ppm.jam)", ...DOSES.map(d => r2(ct(d).sum, 1) ?? "")], ["CT (g.jam/m3)", ...DOSES.map(d => r2(ct(d).sum / K, 3) ?? "")]];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(m), "Monitoring");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(c), "Chart");
  const rt = [["TABEL RETENSI GAS FOSFIN"], ["Dosis", "Waktu (jam)", "Atas (ppm)", "Tengah (ppm)", "Bawah (ppm)", "Rata-rata (ppm)", "Retensi (%)", "Penurunan (%)", "Rata-rata retensi (%)", "Keterangan"]];
  DOSES.forEach(d => retInfo(d).forEach(r => { if (r.a == null) return; const g = get(d, r.h); rt.push([d + " gr/m3", r.h, g.atas_ppm, g.tengah_ppm, g.bawah_ppm, r2(r.a), r2(r.ret, 1), r2(100 - r.ret, 1), r.ref ?? "", stText(r.st)]); }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rt), "Retensi");
  const lk = [["LAJU KEBOCORAN & PREDIKSI KONSENTRASI AKHIR"], ["k = ln(C1/C2) / dt ; C(t) = C0 * e^(-k*t)"], [roomSummary(roomOf(sess))], ["Dosis", "C1 puncak (ppm)", "Jam puncak", "C2 terakhir (ppm)", "Jam terakhir", "k (/jam)", "Waktu paruh (jam)", "Hilang per 12 jam (%)", "Jam prediksi", "Prediksi (ppm)", "Prediksi retensi (%)", "Rata-rata retensi uji (%)", "Keterangan"]];
  DOSES.forEach(d => { const L = leakInfo(d); if (L) lk.push([d + " gr/m3", r2(L.peak), L.peakH, r2(L.last.a), L.last.h, L.k == null ? "" : +L.k.toFixed(6), L.t12 == null ? "" : r2(L.t12, 1), L.loss12 == null ? "" : r2(L.loss12, 2), L.endH, L.pred == null ? "" : r2(L.pred), L.predRet == null ? "" : r2(L.predRet, 1), L.refEnd ?? "", stText(L.st)]); });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(lk), "Kebocoran");
  XLSX.writeFile(wb, `Monitoring_Fosfin_${sess.start_date}.xlsx`);
}

// ====== IMPOR EXCEL (file hasil Ekspor aplikasi ini) ======
function importXlsx(ev) {
  const f = ev.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = e => { try { parseWorkbook(e.target.result, f.name); } catch (err) { toast("Gagal membaca file: " + err.message); } };
  rd.readAsArrayBuffer(f); ev.target.value = "";
}
function parseWorkbook(buf, name) {
  const wb = XLSX.read(buf, { type: "array" });
  const ws = wb.Sheets["Monitoring"] || wb.Sheets[wb.SheetNames[0]];
  const a = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
  const hi = a.findIndex(r => String(r[0]).trim() === "Dosis");
  if (hi < 0) throw new Error("baris header 'Dosis' tidak ditemukan");
  const mapH = x => { const t = String(x).trim().toUpperCase(); return t === "T0" ? 0 : t === "" ? NaN : Number(t); };
  let hrs = a[hi].slice(3).map(mapH);
  if (!hrs.some(x => !isNaN(x))) hrs = (a[hi + 1] || []).slice(3).map(mapH);
  const maxH = Math.max(...hrs.filter(x => !isNaN(x)));
  const info = String(a[2]?.[0] || "");
  const dm = info.match(/(\d{4}-\d{2}-\d{2})/), du = info.match(/(\d+)\s*hari/);
  const duration = du && [3, 5, 7].includes(+du[1]) ? +du[1] : ([3, 5, 7].find(x => x * 24 >= maxH) || 7);
  const ENV = { "suhu dalam": "temp_in", "suhu luar": "temp_out", "rh dalam": "rh_in", "rh luar": "rh_out", "jam monitoring": "measured_at" };
  const map = {}; let dose = null, pos = null;
  for (let i = hi + 1; i < a.length; i++) {
    const r = a[i], c0 = String(r[0]).trim(), c1 = String(r[1]).trim().toLowerCase(), c2 = String(r[2]).trim().toLowerCase();
    const m = c0.match(/^(\d+)\s*gr/i); if (m) dose = +m[1];
    if (!DOSES.includes(dose)) continue;
    if (POS.includes(c1)) pos = c1;
    let key = null;
    if ((c2 === "ppm" || c2.startsWith("gr")) && pos) key = pos + (c2 === "ppm" ? "_ppm" : "_gr");
    else key = ENV[c1.replace(/\s*\(.*\)/, "")] || ENV[(c0.toLowerCase().replace(/\s*\(.*\)/, "") + " " + c2).trim()] || null;
    if (!key) continue;
    hrs.forEach((h, j) => {
      if (isNaN(h)) return;
      const raw = r[3 + j]; if (raw === "" || raw == null) return;
      const rec = map[dose + "|" + h] || (map[dose + "|" + h] = { dose, hour_mark: h, input_unit: "ppm", measured_at: null });
      if (key === "measured_at") { const s0 = String(raw).replace(" ", "T"), d = /^\d{4}-\d{2}-\d{2}/.test(s0) ? new Date(s0) : new Date(NaN); rec.measured_at = isNaN(d) ? null : d.toISOString(); }
      else rec[key] = Number(String(raw).replace(",", "."));
    });
  }
  const recs = Object.values(map).filter(rc => POS.some(p => rc[p + "_ppm"] != null || rc[p + "_gr"] != null));
  if (!recs.length) throw new Error("tidak ada data konsentrasi ditemukan");
  recs.forEach(rc => {
    POS.forEach(p => { rc[p + "_ppm"] ??= null; rc[p + "_gr"] ??= null; });
    if (POS.some(p => rc[p + "_gr"] != null)) {            // diinput dalam gr/m3 → ppm wajib = gr x 719
      rc.input_unit = "gr_m3";
      POS.forEach(p => { if (rc[p + "_ppm"] == null && rc[p + "_gr"] != null) rc[p + "_ppm"] = r2(rc[p + "_gr"] * K); });
    }
  });
  const hv = hrs.filter(x => !isNaN(x)).sort((a, b) => a - b), ivImp = hv.length > 1 && hv.every((x, i) => i === 0 || x - hv[i - 1] === 24) ? 24 : 12;
  sess = { id: null, interval_hours: ivImp, ...roomFromTag(info), title: String(a[0]?.[0] || "MONITORING KONSENTRASI GAS FUMIGASI"), subtitle: String(a[1]?.[0] || ""), start_date: dm ? dm[1] : "-", duration_days: duration };
  rows = recs; curHour = null; $("sessSel").selectedIndex = -1;
  $("srcBanner").textContent = `Mode tampilan dari file: ${name} (${recs.length} titik data). Input & penyimpanan dinonaktifkan; pilih sesi di dropdown untuk kembali ke Supabase.`;
  $("srcBanner").classList.remove("hidden");
  renderAll(); tab("matrix"); toast("File berhasil dimuat");
}
