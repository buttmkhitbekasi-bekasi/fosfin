# FumiTrack Pro — struktur proyek

```
index.html            kerangka halaman (tanpa logika)
js/config.js          Supabase, konstanta, helper
js/tabs.js            navigasi tab
js/store.js           sesi, data, antrean offline & cache
js/calc.js            rata-rata, CT product, RUMUS k & PREDIKSI (fungsi murni + leakInfo)
js/room.js            ruang fumigasi: volume, S/V, kebutuhan gas, status indikatif, form jenis uji
js/render.js          kunci sesi baru, tabel monitoring
js/entry.js           form lapangan, validasi, simpan
js/audit.js           jejak koreksi
js/ct.js              tabel CT product, grafik konsentrasi
js/retention.js       tabel retensi, dashboard (kartu k, waktu paruh, prediksi)
js/leak.js            tab "Kebocoran & Prediksi" (simulator skenario k)
js/io.js              ekspor/impor Excel (sheet Retensi & Kebocoran)
js/main.js            inisialisasi
sw.js, manifest.webmanifest   mode offline (PWA)
schema.sql / schema_update.sql  database Supabase
tests/calc.test.js    uji rumus: node tests/calc.test.js
tests/room.test.js    uji rumus ruang: node tests/room.test.js
```

Rumus:
- k = ln(C₁ / C₂) / Δt  (C₁ = rerata puncak, C₂ = rerata pengamatan terakhir, Δt = selang jam)
- Waktu paruh t½ = ln 2 / k
- C(t) = C₀ · e^(−k·t)  (C₀ = rerata pengamatan terakhir, t = sisa jam sampai jam akhir)

Hosting: letakkan semua berkas (termasuk folder `js/` dan `logo-barantin.png`) di satu situs HTTPS.
