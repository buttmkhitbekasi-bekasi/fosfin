function renderCT() {
  const H = hours(), C = DOSES.map(ct);
  const th = t => `<th class="border p-2">${t}</th>`;
  const tbl = (title, unit, div, dec) => {
    let h = `<h3 class="font-bold mt-6 mb-2">${title}</h3><table class="w-full text-xs border-collapse"><thead class="bg-slate-100"><tr>${th("Waktu (jam)")}${DOSES.map(d => th(d + " gr/m³")).join("")}</tr></thead><tbody>`;
    H.forEach((x, i) => h += `<tr><td class="border p-2 font-semibold">${x}</td>${C.map((c, k) => `<td class="border p-2 text-center">${avg(DOSES[k], x, "ppm") == null ? "-" : (c.cum[i] / div).toFixed(dec)}</td>`).join("")}</tr>`);
    return h + `</tbody><tfoot class="bg-emerald-50 font-bold"><tr><td class="border p-2">Total CT (${unit})</td>${C.map(c => `<td class="border p-2 text-center">${c.sum ? (c.sum / div).toFixed(dec) : "-"}${c.skipped ? `<div class="text-[10px] font-normal text-amber-700">${c.skipped} langkah dilewati (data kurang)</div>` : ""}</td>`).join("")}</tr></tfoot></table>`;
  };
  let h = `<h3 class="font-bold mb-2">Rerata Konsentrasi (ppm)</h3><table class="w-full text-xs border-collapse"><thead class="bg-slate-100"><tr>${th("Waktu (jam)")}${DOSES.map(d => th(d + " gr/m³ (ppm)")).join("")}</tr></thead><tbody>`;
  H.forEach(x => h += `<tr><td class="border p-2 font-semibold">${x}</td>${DOSES.map(d => `<td class="border p-2 text-center">${fmt(r2(avg(d, x, "ppm")))}</td>`).join("")}</tr>`);
  h += `</tbody></table>` + tbl("Perhitungan CT Product — ppm·jam", "ppm·jam", 1, 1) + tbl("Perhitungan CT Product — g·jam/m³ (= ppm·jam ÷ " + K + ")", "g·jam/m³", K, 3);
  h += `<p class="mt-3 text-[11px] text-slate-500">CT kumulatif sampai waktu tersebut = Σ (T<sub>n+1</sub> − T<sub>n</sub>) × √(C<sub>n</sub> × C<sub>n+1</sub>), C = rerata 3 posisi (ppm). Konversi ke g·jam/m³ hanya pada hasil CT; data ppm tidak diubah.</p>`;
  $("tab-ct").innerHTML = h;
}

function renderChart() {
  const H = hours();
  const ds = DOSES.map(d => ({ label: d + " gr/m³", data: H.map(x => r2(avg(d, x, "ppm"))), borderColor: COLORS[d], tension: .3, spanGaps: true }));
  if (chart) chart.destroy();
  chart = new Chart($("cv"), { type: "line", data: { labels: H.map(x => x + " j"), datasets: ds },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, title: { display: true, text: "Rerata PH₃ (ppm)" } }, x: { title: { display: true, text: "Waktu paparan" } } } } });
}
