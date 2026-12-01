// Jalankan: node tests/calc.test.js
const assert = require("assert");
global.module = module;
const { leakK, halfLife, predictC } = require("../js/calc.js");
const near = (a, b, e = 1e-9) => assert(Math.abs(a - b) < e, `${a} != ${b}`);

// k = ln(C1/C2)/Δt  (Ulangan 3: puncak 1096,667 ppm jam 24 → 713,333 ppm jam 168)
const k = leakK(1096.6666667, 713.3333333, 144);
near(k, Math.log(1096.6666667 / 713.3333333) / 144);
console.log("k Ulangan 3 =", k.toFixed(6), "/jam; t½ =", halfLife(k).toFixed(1), "jam");
// C(t) = C0·e^(−kt) konsisten dengan k: memprediksi kembali C2
near(predictC(1096.6666667, k, 144), 713.3333333, 1e-6);
// Kasus tidak valid
assert.strictEqual(leakK(0, 100, 12), null); assert.strictEqual(leakK(100, 100, 0), null); assert.strictEqual(halfLife(0), null);
// Waktu paruh: setelah t½ konsentrasi tinggal separuh
near(predictC(1000, 0.01, halfLife(0.01)), 500, 1e-9);
console.log("semua tes rumus lolos");
