// ====== PERHITUNGAN ======
function avg(d, h, key) { // key: 'gr' | 'ppm'
  const r = get(d, h); if (!r) return null;
  const v = POS.map(p => r[`${p}_${key}`]).filter(x => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
// CT = Σ (T(n+1) − T(n)) × √(Cn × Cn+1)   [C = rerata ppm → ppm·jam]
function ct(d) {
  const H = hours(); let sum = 0, skipped = 0; const cum = [0];
  for (let i = 0; i < H.length - 1; i++) {
    const a = avg(d, H[i], "ppm"), b = avg(d, H[i + 1], "ppm");
    if (a == null || b == null) skipped++; else sum += (H[i + 1] - H[i]) * Math.sqrt(a * b);
    cum.push(sum);
  }
  return { sum, skipped, cum };
}

// ====== LAJU KEBOCORAN (k) & PREDIKSI KONSENTRASI AKHIR (fungsi murni, bisa diuji di Node) ======
const leakK = (c1, c2, dt) => (c1 > 0 && c2 > 0 && dt > 0) ? Math.log(c1 / c2) / dt : null;   // k = ln(C1/C2) / Δt
const halfLife = k => (k > 0 ? Math.LN2 / k : null);                                          // t½ = ln 2 / k
const predictC = (c0, k, t) => c0 * Math.exp(-k * t);                                          // C(t) = C0 · e^(−k·t)

// k dihitung dari rerata puncak (C1) ke pengamatan terakhir (C2); prediksi dimulai dari pengamatan terakhir (C0) sampai jam akhir.
function leakInfo(d, mult = 1) {
  const R = retInfo(d).filter(r => r.a != null); if (!R.length) return null;
  const H = hours(), endH = H[H.length - 1], peakH = R[0].peakH, pk = R.find(r => r.h === peakH), last = R[R.length - 1];
  const steps = {};   // k antar dua pengamatan berurutan setelah puncak
  for (let i = 1; i < R.length; i++) if (R[i].h > peakH) steps[R[i].h] = leakK(R[i - 1].a, R[i].a, R[i].h - R[i - 1].h);
  const k = last.h > peakH ? leakK(pk.a, last.a, last.h - peakH) : null, ke = k == null ? null : k * mult, remain = endH - last.h;
  const conc = {}, ret = {};
  if (ke != null) H.forEach(h => { if (h >= last.h) { const c = predictC(last.a, ke, h - last.h); conc[h] = c; ret[h] = c / pk.a * 100; } });
  const pred = ke == null ? null : predictC(last.a, ke, remain), predRet = pred == null ? null : pred / pk.a * 100, refEnd = REF[endH] ?? null;
  return { k, ke, t12: halfLife(ke), loss12: ke == null ? null : (1 - Math.exp(-12 * ke)) * 100, peakH, peak: pk.a, last, endH, remain,
    pred, predRet, refEnd, ratio: ke == null ? null : ke / K_REF, steps, conc, ret,
    st: predRet == null || refEnd == null ? null : (Math.round(predRet * 10) / 10 >= refEnd ? "aman" : "topup") };
}
if (typeof module !== "undefined") module.exports = { leakK, halfLife, predictC };
