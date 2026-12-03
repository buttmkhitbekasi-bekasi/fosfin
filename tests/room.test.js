// Jalankan: node tests/room.test.js
const assert = require("assert");
global.module = module;
const { roomVolume, roomArea, roomSV, gasNeed, REF_ROOM } = require("../js/room.js");
const near = (a, b, e = 1e-9) => assert(Math.abs(a - b) < e, `${a} != ${b}`);
// Chamber acuan 1 × 1 × 2 m: V = 2 m³, A = 10 m², S/V = 5 /m
near(roomVolume(1, 1, 2), 2); near(roomArea(1, 1, 2), 10); near(roomSV(1, 1, 2), 5);
// Kebutuhan gas = dosis × volume: 2/3/4 gr/m³ di 2 m³ = 4/6/8 g
assert.deepStrictEqual([2, 3, 4].map(d => gasNeed(d, 2)), [4, 6, 8]);
// Contoh ruang lapang 4 × 3 × 2 m: V = 24 m³, A = 52 m², S/V ≈ 2,17 /m
near(roomVolume(4, 3, 2), 24); near(roomArea(4, 3, 2), 52); near(roomSV(4, 3, 2), 52 / 24);
// Input tidak valid
assert.strictEqual(roomVolume(0, 1, 2), null); assert.strictEqual(roomSV(1, -1, 2), null); assert.strictEqual(gasNeed(2, null), null);
assert.deepStrictEqual(REF_ROOM, { p: 1, l: 1, t: 2, tutup: "chamber" });
console.log("semua tes ruang lolos");
