// ====== RETENSI (acuan = retensi uji Ulangan 3, dosis 2 gr/m³, Chamber 1, 10 Nov; dinilai mulai jam puncak) ======
const REF = { 0: 56.8, 12: 93.9, 24: 100, 36: 96.2, 48: 95.7, 60: 93.5, 72: 88.0, 84: 86.3, 96: 83.6, 108: 80.2, 120: 77.4, 132: 73.9, 144: 71.7, 156: 68.8, 168: 65.0 };
const K_REF = leakK(REF[24], REF[168], 144);   // laju kebocoran acuan (uji Ulangan 3), per jam
let retDose = 2, visD = [...DOSES], retChart = null;
const badgeBase = st => ({
  aman: '<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">Aman</span>',
  topup: '<span class="px-2 py-0.5 rounded bg-red-100 text-red-700 font-semibold">Di bawah rata-rata retensi</span>',
  awal: '<span class="text-slate-400">Belum dinilai (sebelum puncak)</span>' }[st] || "-");
const badge = st => badgeBase(st) + ((st === "aman" || st === "topup") && roomIndicative() ? '<span class="ml-1 text-[10px] italic text-slate-500">(indikatif)</span>' : "");
const stText = st => ({ aman: "Aman", topup: "Di bawah rata-rata retensi", awal: "Belum dinilai (sebelum puncak)" }[st] || "");
function retInfo(d) { // Retensi = rerata ppm ÷ rerata ppm tertinggi × 100; status dinilai mulai jam puncak
  const H = hours(), av = H.map(h => avg(d, h, "ppm")), peak = Math.max(0, ...av.filter(x => x != null));
  const peakH = peak ? H[av.indexOf(peak)] : null;
  return H.map((h, i) => {
    if (av[i] == null || !peak) return { h, a: null };
    const ret = av[i] / peak * 100, ref = REF[h] ?? null;
    return { h, a: av[i], ret, ref, peakH, st: h < peakH ? "awal" : ref == null ? "-" : (Math.round(ret * 10) / 10 >= ref ? "aman" : "topup") };
  });
}
function renderRet() {
  if (!sess) { $("tab-ret").innerHTML = '<p class="p-6 text-slate-500">Belum ada sesi.</p>'; return; }
  const pills = DOSES.map(d => `<button onclick="retDose=${d};renderRet()" class="px-4 py-1.5 rounded-full border text-xs font-semibold ${d === retDose ? "bg-emerald-600 text-white border-emerald-600" : "bg-white"}">Dosis ${d} gr/m³</button>`).join("");
  const td = (v, c = "") => `<td class="border p-2 text-center ${c}">${v}</td>`;
  const L = leakInfo(retDose);
  const body = retInfo(retDose).map(r => {
    const g = get(retDose, r.h) || {}, ok = r.a != null;
    return `<tr class="${r.st === "topup" ? "bg-red-50" : ""}"><td class="border p-2 font-semibold">${r.h}</td>${POS.map(p => td(fmt(g[p + "_ppm"]))).join("")}${td(ok ? fmt(r2(r.a)) : "-", "font-semibold")}${td(ok ? r2(r.ret, 1) : "-")}${td(ok ? r2(100 - r.ret, 1) : "-")}${td(r.ref ?? "-", "text-slate-500")}${td(L && L.steps[r.h] != null ? L.steps[r.h].toFixed(5) : "-", "text-slate-500")}<td class="border p-2">${ok ? badge(r.st) : "-"}</td></tr>`;
  }).join("");
  $("tab-ret").innerHTML = `<div class="bg-white rounded-xl border p-4 space-y-3 overflow-auto"><div class="flex gap-2 flex-wrap items-center"><b>Tabel Retensi Gas Fosfin</b>${pills}</div>
  <table class="w-full text-xs border-collapse"><thead class="bg-slate-100"><tr>${["Waktu (jam)", "Atas (ppm)", "Tengah (ppm)", "Bawah (ppm)", "Rata-rata (ppm)", "Retensi (%)", "Penurunan (%)", "Rata-rata retensi (%)", "k antar-jam (/jam)", "Keterangan"].map(t => `<th class="border p-2">${t}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table>
  <p class="text-[11px] text-slate-500">Terisi otomatis dari Form Input Lapangan. Retensi = rerata ppm ÷ rerata ppm tertinggi × 100. Penilaian dimulai saat pengukuran tertinggi tercapai (jam puncak). Sejak jam puncak: retensi di bawah rata-rata retensi uji pada jam yang sama → "Di bawah rata-rata retensi"; sama atau di atas → "Aman". k antar-jam = ln(C₁/C₂) ÷ Δt antara dua pengamatan berurutan setelah puncak.${roomIndicative() ? " Ruang sesi ini berbeda dari ruang acuan, jadi status bersifat indikatif." : ""}</p></div>
  <div class="bg-white rounded-xl border p-4 text-xs space-y-1.5"><b class="text-sm">Kesimpulan Uji Retensi (Ulangan 3, dosis 2 gr/m³, Chamber 1, 10 Nov)</b>
  <p>• Rerata konsentrasi tertinggi 1.097 ppm dicapai pada jam 24; retensi mulai dihitung dari jam tersebut (100%).</p>
  <p>• Retensi: jam 36 = 96,2%; 48 = 95,7%; 72 = 88,0%; 96 = 83,6%; 120 = 77,4%; 144 = 71,7%; 168 = 65,0%. Gas berkurang ± 35% selama 7 hari.</p>
  <p>• Rata-rata retensi uji (kolom di tabel) dipakai sebagai acuan tiap jam: sejak puncak, retensi di bawah nilai itu → "Di bawah rata-rata retensi"; sama atau lebih → "Aman". Sebelum jam puncak belum dinilai.</p>
  <p>• Asumsi: uji retensi hanya satu ulangan (Ulangan 3, satu chamber, dosis 2 gr/m³), sehingga acuan = nilai ulangan itu sendiri tanpa sebaran. Acuan yang sama dipakai untuk dosis 3 dan 4 karena retensi berupa rasio terhadap puncak.</p></div>`;
}
function toggleD(d, on) { visD = on ? [...new Set([...visD, d])] : visD.filter(x => x !== d); renderDash(); }
function renderDash() {
  if (retChart) { retChart.destroy(); retChart = null; }
  if (!sess) { $("tab-dash").innerHTML = '<p class="p-6 text-slate-500">Belum ada sesi. Buat sesi baru atau impor Excel.</p>'; return; }
  const H = hours(); const alerts = [];
  const cards = DOSES.map(d => {
    const R = retInfo(d), obs = R.filter(r => r.a != null), last = obs.length ? obs[obs.length - 1] : null;
    const pk = obs.length ? Math.max(...obs.map(r => r.a)) : null, pkh = obs.find(r => r.a === pk)?.h;
    const L = leakInfo(d);
    if (L && L.st === "topup" && L.remain > 0) alerts.push(`Dosis ${d} gr/m³: prediksi jam ${L.endH} ${r2(L.predRet, 1)}% &lt; rata-rata retensi ${L.refEnd}%`);
    if (last && last.st === "topup") alerts.push(`Dosis ${d} gr/m³ (jam ${last.h}): retensi ${r2(last.ret, 1)}% &lt; rata-rata retensi ${last.ref}%`);
    return `<div onclick="retDose=${d};renderRet();tab('ret')" class="cursor-pointer hover:shadow-md transition bg-white rounded-xl border p-4 space-y-2" style="border-top:4px solid ${COLORS[d]}">
      <div class="flex justify-between"><b>${d} gr/m³</b><span class="text-xs text-slate-500">${obs.length}/${H.length} titik</span></div>
      <div class="h-1.5 bg-slate-100 rounded"><div class="h-1.5 rounded" style="width:${obs.length / H.length * 100}%;background:${COLORS[d]}"></div></div>
      <div class="grid grid-cols-3 gap-2 text-center text-xs">
        <div><div class="text-slate-500">Puncak</div><b>${pk == null ? "-" : fmt(r2(pk, 0))} ppm</b><div class="text-[10px] text-slate-400">${pkh == null ? "" : "jam " + pkh}</div></div>
        <div><div class="text-slate-500">Rerata terakhir</div><b>${last ? fmt(r2(last.a, 0)) : "-"} ppm</b><div class="text-[10px] text-slate-400">${last ? "jam " + last.h : ""}</div></div>
        <div><div class="text-slate-500">Retensi</div><b>${last ? r2(last.ret, 1) + "%" : "-"}</b><div class="text-[10px] text-slate-400">${last && last.ref ? "rata-rata uji " + last.ref + "%" : ""}</div></div></div>
      <div class="grid grid-cols-3 gap-2 text-center text-xs border-t pt-2">
        <div><div class="text-slate-500">k (/jam)</div><b>${L && L.k != null ? L.k.toFixed(5) : "-"}</b></div>
        <div><div class="text-slate-500">Waktu paruh</div><b>${L && L.t12 != null ? fmt(r2(L.t12, 0)) + " j" : "-"}</b></div>
        <div><div class="text-slate-500">${L && L.remain === 0 ? "Aktual" : "Prediksi"} jam ${H[H.length - 1]}</div><b>${L && L.pred != null ? fmt(r2(L.pred, 0)) + " ppm" : "-"}</b><div class="text-[10px] text-slate-400">${L && L.predRet != null ? r2(L.predRet, 1) + "%" : ""}</div></div></div>
      <div>${last ? badge(last.st) : '<span class="text-slate-400 text-xs">Belum ada data</span>'}</div></div>`;
  }).join("");
  const chips = DOSES.map(d => `<label class="flex items-center gap-1 text-xs"><input type="checkbox" ${visD.includes(d) ? "checked" : ""} onchange="toggleD(${d},this.checked)"><span class="w-2.5 h-2.5 rounded-full" style="background:${COLORS[d]}"></span>${d} gr/m³</label>`).join("");
  $("tab-dash").innerHTML = `<div class="bg-white rounded-xl border p-4"><b>${sess.title}</b><div class="text-xs text-slate-500">${sess.subtitle || ""} · mulai ${sess.start_date} · ${sess.duration_days} hari · tiap ${sess.interval_hours || 12} jam</div><div class="text-xs text-slate-600 mt-1">${roomSummary(roomOf(sess))}</div>${roomIndicative() ? '<div class="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2 mt-2">Ruang sesi ini berbeda dari ruang acuan (chamber 1×1×2 m, uji terap). Status retensi dan laju kebocoran dibandingkan dengan acuan tersebut dan bersifat <b>indikatif</b>; nilai k bergantung pada ukuran ruang dan penyegelan.</div>' : ""}</div>
    ${alerts.length ? `<div class="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 text-sm"><b>Di bawah rata-rata retensi</b><ul class="list-disc ml-5 text-xs">${alerts.map(a => `<li>${a}</li>`).join("")}</ul></div>` : ""}
    <div class="grid md:grid-cols-3 gap-3">${cards}</div>
    <div class="bg-white rounded-xl border p-4"><div class="flex flex-wrap gap-4 items-center mb-2"><b class="text-sm">Retensi vs Rata-rata Retensi Uji</b>${chips}</div><div class="h-[360px]"><canvas id="cvRet"></canvas></div></div>`;
  retChart = new Chart($("cvRet"), { type: "line", data: { labels: H.map(h => h + " j"), datasets: [
    ...visD.map(d => ({ label: d + " gr/m³", data: retInfo(d).map(r => r.a == null ? null : r2(r.ret, 1)), borderColor: COLORS[d], tension: .3, spanGaps: true })),
    ...visD.map(d => { const L = leakInfo(d); return { label: d + " gr/m³ (prediksi)", data: H.map(h => L && L.ret[h] != null ? r2(L.ret[h], 1) : null), borderColor: COLORS[d], borderDash: [3, 3], pointRadius: 0, tension: .3, spanGaps: true }; }),
    { label: "Rata-rata retensi uji", data: H.map(h => REF[h] ?? null), borderColor: "#dc2626", borderDash: [6, 4], pointRadius: 0, spanGaps: true }] },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 105, title: { display: true, text: "Retensi (%)" } }, x: { title: { display: true, text: "Waktu paparan" } } } } });
}
