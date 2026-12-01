// ====== RENDER ======
function updateLock() {
  const b = $("btnNew"), m = $("lockMsg");
  let locked = false, msg = "";
  if (sess && sess.id) {
    const maxH = hours().slice(-1)[0], miss = DOSES.filter(d => !get(d, maxH));
    if (miss.length) { locked = true; msg = `Sesi aktif belum selesai: pengamatan jam ke-${maxH} belum diinput untuk dosis ${miss.join(", ")} gr/m³. Tombol Buat Sesi Baru terkunci sampai semua dosis selesai.`; }
  }
  b.disabled = locked; b.classList.toggle("opacity-50", locked); b.classList.toggle("cursor-not-allowed", locked);
  m.textContent = msg; m.classList.toggle("hidden", !locked);
}
const defaultHour = () => rows.length ? Math.max(...rows.map(r => r.hour_mark)) : 0;
function renderAll(opt = {}) {
  updateLock();
  if (!sess) { ["matrix", "ct", "ret", "leak", "dash"].forEach(k => $("tab-" + k).innerHTML = '<p class="p-6 text-slate-500">Belum ada sesi. Buat sesi baru di atas.</p>'); $("doseCards").innerHTML = ""; return; }
  const H = hours(); if (curHour == null || !H.includes(curHour)) curHour = defaultHour();
  $("hSel").innerHTML = H.map(h => `<option value="${h}" ${h === curHour ? "selected" : ""}>${h === 0 ? "T0" : h + " jam"}</option>`).join("");
  renderMatrix(); if (!opt.keepForm) renderForm(); renderCT(); renderChart(); renderRet(); renderLeak(); renderDash(); tab(document.querySelector(".tab:not(.hidden)")?.id.replace("tab-", "") || "dash");
}

function renderMatrix() {
  const H = hours();
  const cell = (v, bold) => `<td class="border px-2 py-1 text-center ${bold ? "font-bold bg-emerald-50" : ""}">${fmt(v)}</td>`;
  let h = `<table class="w-full text-xs border-collapse"><thead class="bg-slate-100 sticky top-0"><tr><th class="border p-2">Dosis</th><th class="border p-2">Posisi</th><th class="border p-2">Satuan</th>${H.map(x => `<th class="border p-2">${x === 0 ? "T0" : x}</th>`).join("")}</tr></thead><tbody>`;
  DOSES.forEach(d => {
    POS.forEach((p, pi) => ["gr", "ppm"].forEach((u, ui) => {
      h += "<tr>";
      if (!pi && !ui) h += `<td rowspan="11" class="border p-2 font-bold text-center bg-slate-50">${d} gr/m³</td>`;
      if (!ui) h += `<td rowspan="2" class="border p-2 text-center font-semibold capitalize">${p}</td>`;
      h += `<td class="border px-2 text-center">${u === "gr" ? "gr/m³" : "ppm"}</td>`;
      H.forEach(x => { const r = get(d, x); const v = (u === "gr" && r?.input_unit !== "gr_m3") ? null : r?.[`${p}_${u}`]; h += cell(v, r && r.input_unit === (u === "gr" ? "gr_m3" : "ppm")); });
      h += "</tr>";
    }));
    [["Suhu dalam (°C)", "temp_in"], ["Suhu luar (°C)", "temp_out"], ["RH dalam (%)", "rh_in"], ["RH luar (%)", "rh_out"]].forEach(([l, k]) => {
      h += `<tr class="bg-sky-50"><td colspan="2" class="border px-2 py-1 font-medium">${l}</td>${H.map(x => cell(get(d, x)?.[k])).join("")}</tr>`;
    });
    h += `<tr class="bg-amber-50 border-b-2 border-slate-400"><td colspan="2" class="border px-2 py-1 font-medium">Jam monitoring</td>${H.map(x => { const r = get(d, x); return `<td class="border px-1 text-center text-[10px]">${r && r.measured_at ? new Date(r.measured_at).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "-"}</td>`; }).join("")}</tr>`;
  });
  $("tab-matrix").innerHTML = h + `</tbody></table><p class="p-3 text-[11px] text-slate-500">Tabel hanya-baca. Sel tebal hijau = satuan yang diinput. Input ppm dicatat apa adanya (tidak diubah ke gr/m³); input gr/m³ otomatis diubah ke ppm (× ${K}).</p>`;
}
