// ====== TAB ======
const TABS = [["dash", "Dashboard"], ["matrix", "Tabel Monitoring"], ["chart", "Grafik"], ["entry", "Form Input Lapangan"], ["ret", "Tabel Retensi"], ["leak", "Kebocoran & Prediksi"], ["audit", "Jejak Koreksi"], ["ct", "Perhitungan CT Product"]];
$("tabs").innerHTML = TABS.map(([k, l]) => `<button id="tb-${k}" onclick="tab('${k}')" class="px-4 py-2 border-b-2 whitespace-nowrap">${l}</button>`).join("");
function tab(k) {
  document.querySelectorAll(".tab").forEach(e => e.classList.add("hidden"));
  $("tab-" + k).classList.remove("hidden");
  TABS.forEach(([x]) => $("tb-" + x).className = "px-4 py-2 border-b-2 whitespace-nowrap " + (x === k ? "border-emerald-600 text-emerald-700 font-semibold" : "border-transparent text-slate-500"));
  if (k === "chart" && sess) renderChart();
  if (k === "dash" && sess) renderDash();
  if (k === "leak" && sess) renderLeak();
  if (k === "audit" && sess) renderAudit();
}
