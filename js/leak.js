// ====== TAB KEBOCORAN & PREDIKSI ======
let kMult = 1, leakChart = null;
const k5 = v => v == null ? "-" : v.toFixed(5);
function leakCard(d, L, endH) {
  const box = c => `<div class="bg-white rounded-xl border p-4 space-y-2" style="border-top:4px solid ${COLORS[d]}">${c}</div>`;
  if (!L) return box(`<b>${d} gr/m³</b><p class="text-xs text-slate-500">Belum ada data.</p>`);
  if (L.k == null) return box(`<b>${d} gr/m³</b><p class="text-xs text-slate-500">k belum dapat dihitung: belum ada pengamatan setelah jam puncak (jam ${L.peakH}).</p>`);
  return box(`<div class="flex justify-between flex-wrap"><b>${d} gr/m³</b><span class="text-[11px] text-slate-500">C₁ ${fmt(r2(L.peak, 0))} ppm (jam ${L.peakH}) → C₂ ${fmt(r2(L.last.a, 0))} ppm (jam ${L.last.h})</span></div>
    <div class="grid grid-cols-3 gap-2 text-center text-xs">
      <div><div class="text-slate-500">k (/jam)</div><b class="text-base">${k5(L.ke)}</b>${kMult !== 1 ? `<div class="text-[10px] text-amber-700">skenario ×${kMult}</div>` : ""}</div>
      <div><div class="text-slate-500">Waktu paruh</div><b class="text-base">${fmt(r2(L.t12, 0))} j</b></div>
      <div><div class="text-slate-500">Hilang / 12 jam</div><b class="text-base">${r2(L.loss12, 2)}%</b></div></div>
    <div class="rounded-lg bg-slate-50 p-3 text-center"><div class="text-[11px] text-slate-500">${L.remain ? `Prediksi konsentrasi jam ${endH} (sisa ${L.remain} jam)` : `Konsentrasi aktual jam ${endH}`}</div>
      <div class="text-2xl font-bold">${fmt(r2(L.pred, 0))} ppm</div>
      <div class="text-xs text-slate-500">retensi ${r2(L.predRet, 1)}%${L.refEnd != null ? ` · rata-rata uji ${L.refEnd}%` : ""}</div><div class="mt-1">${L.st ? badge(L.st) : ""}</div></div>
    <div class="text-[11px] text-slate-500 text-center">Laju kebocoran ${r2(L.ratio, 2)}× uji Ulangan 3 (k uji ${k5(K_REF)})</div>${kSVline(L)}`);
}
function renderLeak() {
  if (leakChart) { leakChart.destroy(); leakChart = null; }
  const el = $("tab-leak");
  if (!sess) { el.innerHTML = '<p class="p-6 text-slate-500">Belum ada sesi.</p>'; return; }
  const H = hours(), endH = H[H.length - 1], Ls = DOSES.map(d => leakInfo(d, kMult));
  const rowsHtml = H.map(h => `<tr><td class="border p-2 font-semibold">${h}</td>${DOSES.map((d, i) => {
    const L = Ls[i], a = avg(d, h, "ppm"), pr = L && L.conc[h] != null && h > L.last.h ? L.conc[h] : null;
    return `<td class="border p-2 text-center">${a == null ? "-" : fmt(r2(a))}</td><td class="border p-2 text-center text-sky-700">${pr == null ? "-" : fmt(r2(pr))}</td><td class="border p-2 text-center text-slate-500">${L && L.steps[h] != null ? k5(L.steps[h]) : "-"}</td>`;
  }).join("")}</tr>`).join("");
  el.innerHTML = `<div class="bg-white rounded-xl border p-4 space-y-2">
    <div class="flex flex-wrap items-center justify-between gap-3"><b>Laju Kebocoran (k) &amp; Prediksi Konsentrasi Akhir Fumigasi</b>
      <label class="text-xs flex items-center gap-2">Skenario laju kebocoran ×<span id="kVal" class="font-bold w-8">${kMult}</span>
        <input type="range" min="0.5" max="2" step="0.1" value="${kMult}" oninput="$('kVal').textContent=this.value" onchange="kMult=+this.value;renderLeak()">
        <button onclick="kMult=1;renderLeak()" class="border rounded px-2 py-0.5">reset</button></label></div>
    <div class="grid md:grid-cols-2 gap-2 text-xs">
      <div class="bg-slate-50 rounded p-2"><b>k = ln(C₁ ÷ C₂) ÷ Δt</b><br><span class="text-slate-500">C₁ = rerata puncak, C₂ = rerata pengamatan terakhir, Δt = selang jam</span></div>
      <div class="bg-slate-50 rounded p-2"><b>C(t) = C₀ · e<sup>−k·t</sup></b><br><span class="text-slate-500">C₀ = rerata pengamatan terakhir, t = sisa jam sampai jam ${endH}</span></div></div>${roomPanel()}</div>
    <div class="grid md:grid-cols-3 gap-3">${DOSES.map((d, i) => leakCard(d, Ls[i], endH)).join("")}</div>
    <div class="bg-white rounded-xl border p-4"><b class="text-sm">Konsentrasi aktual dan prediksi (ppm)</b> <span class="text-xs text-slate-500">garis putus-putus = prediksi</span><div class="h-[340px]"><canvas id="cvLeak"></canvas></div></div>
    <div class="bg-white rounded-xl border p-4 overflow-auto"><table class="w-full text-xs border-collapse"><thead class="bg-slate-100">
      <tr><th class="border p-2" rowspan="2">Jam</th>${DOSES.map(d => `<th class="border p-2" colspan="3">${d} gr/m³</th>`).join("")}</tr>
      <tr>${DOSES.map(() => ["Aktual (ppm)", "Prediksi (ppm)", "k antar-jam (/jam)"].map(t => `<th class="border p-2 font-medium">${t}</th>`).join("")).join("")}</tr></thead><tbody>${rowsHtml}</tbody></table></div>`;
  leakChart = new Chart($("cvLeak"), { type: "line", data: { labels: H.map(h => h + " j"), datasets: [
    ...DOSES.map(d => ({ label: d + " gr/m³", data: H.map(h => r2(avg(d, h, "ppm"))), borderColor: COLORS[d], tension: .3, spanGaps: true })),
    ...DOSES.map((d, i) => ({ label: d + " gr/m³ (prediksi)", data: H.map(h => Ls[i] && Ls[i].conc[h] != null ? r2(Ls[i].conc[h]) : null), borderColor: COLORS[d], borderDash: [4, 4], pointRadius: 0, tension: .3, spanGaps: true }))] },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, title: { display: true, text: "Rerata PH₃ (ppm)" } }, x: { title: { display: true, text: "Waktu paparan" } } } } });
}
