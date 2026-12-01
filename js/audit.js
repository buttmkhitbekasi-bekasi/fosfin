// ====== JEJAK KOREKSI ======
async function renderAudit() {
  const el = $("tab-audit");
  if (!sess?.id) { el.innerHTML = '<p class="p-6 text-slate-500">Jejak koreksi tersedia untuk sesi Supabase.</p>'; return; }
  if (!navigator.onLine) { el.innerHTML = '<p class="p-6 text-slate-500">Jejak koreksi membutuhkan koneksi internet.</p>'; return; }
  el.innerHTML = '<p class="p-6 text-slate-500">Memuat…</p>';
  const { data, error } = await sb.from("reading_audit").select("*").eq("session_id", sess.id).order("changed_at", { ascending: false }).limit(300);
  if (error) { el.innerHTML = `<p class="p-6 text-red-700">Gagal memuat: ${esc(error.message)} (sudah menjalankan schema_update.sql?)</p>`; return; }
  const LBL = { measured_at: "jam", input_unit: "satuan", atas_ppm: "atas ppm", tengah_ppm: "tengah ppm", bawah_ppm: "bawah ppm", atas_gr: "atas gr/m³", tengah_gr: "tengah gr/m³", bawah_gr: "bawah gr/m³", temp_in: "suhu dalam", temp_out: "suhu luar", rh_in: "RH dalam", rh_out: "RH luar" };
  const val = (k, v) => v == null ? "kosong" : k === "measured_at" ? new Date(v).toLocaleString("id-ID") : v;
  const diff = a => a.action === "insert" ? "Data baru" : Object.keys(LBL).filter(k => (a.old_row?.[k] ?? null) !== (a.new_row?.[k] ?? null)).map(k => `${LBL[k]}: ${val(k, a.old_row?.[k])} → ${val(k, a.new_row?.[k])}`).join("; ") || "-";
  el.innerHTML = `<div class="flex justify-between items-center mb-2"><b>Jejak Koreksi (riwayat perubahan, tidak dapat diubah)</b><button onclick="renderAudit()" class="text-xs border rounded px-3 py-1">Muat ulang</button></div>
  <table class="w-full text-xs border-collapse"><thead class="bg-slate-100"><tr>${["Waktu", "Dosis", "Jam", "Aksi", "Petugas", "Alasan", "Perubahan"].map(t => `<th class="border p-2">${t}</th>`).join("")}</tr></thead><tbody>
  ${data.length ? data.map(a => `<tr class="${a.action === "update" ? "bg-amber-50" : ""}"><td class="border p-2 whitespace-nowrap">${new Date(a.changed_at).toLocaleString("id-ID")}</td><td class="border p-2 text-center">${a.dose}</td><td class="border p-2 text-center">${a.hour_mark}</td><td class="border p-2">${a.action === "insert" ? "Input baru" : "Koreksi"}</td><td class="border p-2">${esc(a.editor)}</td><td class="border p-2">${esc(a.reason)}</td><td class="border p-2">${esc(diff(a))}</td></tr>`).join("") : '<tr><td colspan="7" class="p-4 text-center text-slate-400">Belum ada riwayat.</td></tr>'}</tbody></table>`;
}
