// Musique originale de l'invitation « Seydou & Habi » : kora, cordes, flûte et calebasse.
// Tout est synthétisé ici, sans échantillon extérieur : aucun droit d'auteur à payer ni à créditer.
// Usage : node tools/composer-musique.mjs sortie.wav   puis conversion en MP3.
import { writeFileSync } from "node:fs";

const SR = 44100, BPM = 76, BEAT = 60 / BPM, BARS = 32;
const N = Math.ceil((BARS * 4 * BEAT + 5) * SR);
const dry = [new Float32Array(N), new Float32Array(N)];
const wet = [new Float32Array(N), new Float32Array(N)];
let seed = 2027;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function put(buf, t, gain, pan, send) {
  const at = Math.round(t * SR), l = Math.cos((pan + 1) * Math.PI / 4) * gain, r = Math.sin((pan + 1) * Math.PI / 4) * gain;
  for (let i = 0; i < buf.length && at + i < N; i++) {
    if (at + i < 0) continue;
    const s = buf[i];
    dry[0][at + i] += s * l; dry[1][at + i] += s * r;
    wet[0][at + i] += s * l * send; wet[1][at + i] += s * r * send;
  }
}

// Corde pincée (Karplus-Strong accordé) : le timbre de la kora
function pluck(midi, vel, dur = 3.2) {
  const f = hz(midi), P = SR / f - 0.5, L = Math.floor(P), frac = P - L;
  const c = (1 - frac) / (1 + frac), line = new Float32Array(L), out = new Float32Array(Math.round(dur * SR));
  const bright = 0.22 + vel * 0.4; let lp = 0;
  for (let i = 0; i < L; i++) { lp += bright * ((rnd() * 2 - 1) - lp); line[i] = lp; }
  const pick = Math.max(1, Math.round(L * 0.21)), ex = line.slice();
  for (let i = 0; i < L; i++) line[i] = ex[i] - 0.85 * ex[(i - pick + L) % L];
  const mean = line.reduce((a, b) => a + b, 0) / L;
  let pk = 0; for (let i = 0; i < L; i++) { line[i] -= mean; pk = Math.max(pk, Math.abs(line[i])); }
  for (let i = 0; i < L; i++) line[i] /= pk;
  const loss = 10 ** (-3 / (f * (midi < 55 ? 4.2 : 3.2)));
  let prev = 0, ax = 0, ay = 0, j = 0;
  for (let i = 0; i < out.length; i++) {
    const x = line[j], avg = loss * (0.5 * x + 0.5 * prev); prev = x;
    const y = c * avg + ax - c * ay; ax = avg; ay = y;
    line[j] = y; j = (j + 1) % L;
    out[i] = x * Math.min(1, i / 40) * Math.min(1, (out.length - i) / 4000) * vel;
  }
  return out;
}

// Flûte douce : sinus, un peu d'harmoniques, vibrato progressif
function flute(midi, dur, vel) {
  const n = Math.round((dur + 0.35) * SR), out = new Float32Array(n), f = hz(midi); let ph = 0, nz = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, vib = Math.sin(2 * Math.PI * 4.8 * t) * 0.004 * Math.min(1, t / 0.6);
    ph += 2 * Math.PI * f * (1 + vib) / SR; nz += 0.12 * ((rnd() * 2 - 1) - nz);
    const env = Math.min(1, t / 0.09) * (t > dur ? Math.max(0, 1 - (t - dur) / 0.35) : 1);
    out[i] = (Math.sin(ph) + 0.22 * Math.sin(2 * ph) + 0.07 * Math.sin(3 * ph) + nz * 0.12) * env * env * vel;
  }
  return out;
}

// Nappe de cordes : dents de scie désaccordées, filtrées
function strings(midi, dur, vel) {
  const n = Math.round((dur + 1.2) * SR), out = new Float32Array(n), f = hz(midi);
  const ph = [rnd(), rnd(), rnd()], det = [0.9965, 1, 1.0038]; let a = 0, b = 0;
  const k = 1 - Math.exp(-2 * Math.PI * Math.min(1500, f * 3.2) / SR);
  for (let i = 0; i < n; i++) {
    const t = i / SR; let s = 0;
    for (let v = 0; v < 3; v++) { ph[v] = (ph[v] + f * det[v] / SR) % 1; s += 2 * ph[v] - 1; }
    a += k * (s / 3 - a); b += k * (a - b);
    const e = Math.min(1, t / 0.9) * (t > dur ? Math.max(0, 1 - (t - dur) / 1.2) : 1);
    out[i] = b * e * e * (3 - 2 * e) * vel;
  }
  return out;
}

const shaker = (v) => { const o = new Float32Array(SR * 0.09 | 0); let p = 0; for (let i = 0; i < o.length; i++) { const w = rnd() * 2 - 1; o[i] = (w - p) * Math.min(1, i / 500) * Math.exp(-i / 900) * v; p = w; } return o; };
const calabash = (v) => { const o = new Float32Array(SR * 0.5 | 0); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += 2 * Math.PI * (62 + 50 * Math.exp(-t * 34)) / SR; o[i] = Math.sin(ph) * Math.exp(-t * 11) * Math.min(1, i / 60) * v; } return o; };

// Accords : [basse, notes de l'arpège...]
const C = {
  F: [41, 53, 57, 60, 65, 69], CE: [40, 52, 55, 60, 64, 67], Dm: [38, 50, 57, 62, 65, 69], Bb: [34, 46, 58, 62, 65, 70],
  FA: [45, 53, 57, 60, 65, 72], Gm: [43, 55, 58, 62, 65, 70], C: [36, 48, 55, 60, 64, 67],
};
const A = ["F", "CE", "Dm", "Bb", "FA", "Bb", "Gm", "C"], B = ["Dm", "Bb", "F", "C", "Dm", "Bb", "C", "F"];
const song = ["F", "CE", "Dm", "Bb", ...A, ...B, ...A, "Bb", "C", "F", "F"];
const pattern = [1, 3, 4, 2, 5, 3, 4, 2];

song.forEach((name, bar) => {
  const ch = C[name], t0 = bar * 4 * BEAT, last = bar === song.length - 1, swell = bar < 4 ? 0.75 + bar * 0.06 : 1;
  if (last) { ch.forEach((m, i) => put(pluck(m + (i ? 0 : 0), 0.55, 4.5), t0 + i * 0.09, 0.3, i / 6 - 0.4, 0.5)); put(pluck(77, 0.5, 4.5), t0 + 0.6, 0.28, 0.2, 0.6); }
  else {
    put(pluck(ch[0] + 12 > 52 ? ch[0] : ch[0] + 12, 0.8, 4), t0, 0.34 * swell, -0.1, 0.22);
    put(pluck(ch[1], 0.6, 3), t0 + 2 * BEAT, 0.24 * swell, -0.15, 0.25);
    pattern.forEach((p, i) => put(pluck(ch[p], 0.42 + 0.2 * (i % 4 === 0) + rnd() * 0.08), t0 + i * BEAT / 2 + (rnd() - 0.5) * 0.014 + (i % 2) * 0.012, 0.25 * swell, i % 2 ? 0.38 : -0.38, 0.35));
    if (bar % 4 === 3) [5, 4, 3].forEach((p, i) => put(pluck(ch[p] + 12, 0.35, 2), t0 + (3.25 + i * 0.25) * BEAT, 0.14, 0.5 - i * 0.2, 0.5));
  }
  if (bar >= 4) [ch[1] + (ch[1] < 50 ? 12 : 0), ch[2], ch[3], ...(bar >= 12 ? [ch[4]] : [])].forEach((m, i) => put(strings(m, (last ? 3 : 4) * BEAT, 1), t0 - 0.15, bar >= 20 && bar < 28 ? 0.062 : 0.048, (i - 1.5) * 0.45, 0.7));
  if (bar >= 12 && bar < 30) {
    put(calabash(0.9), t0, 0.17, 0, 0.1); put(calabash(0.6), t0 + 2.5 * BEAT, 0.12, 0.05, 0.1);
    for (let i = 0; i < 8; i++) put(shaker(i % 2 ? 0.9 : 0.5), t0 + i * BEAT / 2, 0.022, 0.3, 0.15);
  }
});

// Mélodies : [note, durée en temps]
const mA = [[69, 1.5], [72, .5], [77, 2], [76, 1.5], [74, .5], [72, 2], [74, 1], [77, 1], [81, 2], [79, .5], [77, .5], [74, 3], [72, 1], [77, 1], [81, 1], [84, 1], [82, 1.5], [81, .5], [79, 1], [77, 1], [79, 1], [81, .5], [79, .5], [74, 2], [76, 2], [79, 1], [72, 1]];
const mB = [[77, 1.5], [76, .5], [74, 2], [74, 1], [77, 1], [82, 2], [81, 1.5], [79, .5], [77, 2], [79, 3], [72, 1], [77, 1.5], [79, .5], [81, 2], [82, 1], [81, 1], [77, 2], [79, 1.5], [81, .5], [79, 1], [76, 1], [77, 4]];
const mEnd = [[74, 2], [77, 2], [76, 2], [79, 2], [77, 4]];
function melody(notes, bar, play) { let b = bar * 4; for (const [m, d] of notes) { play(m, b * BEAT, d * BEAT); b += d; } }
const kora = (m, t, d) => { put(pluck(m, 0.75, Math.min(4, d + 1.8)), t + 0.008, 0.36, 0.12, 0.42); if (d > BEAT * 1.6) put(pluck(m - 12, 0.4, 2.5), t + 0.03, 0.12, -0.2, 0.4); };
const flt = (m, t, d) => put(flute(m, d * 0.94, 1), t, 0.085, -0.12, 0.75);
melody(mA, 4, kora); melody(mB, 12, flt); melody(mB, 12, (m, t, d) => put(pluck(m, 0.4, 2.4), t, 0.15, 0.25, 0.5));
melody(mA, 20, kora); melody(mA, 20, flt); melody(mEnd, 28, kora);

// Réverbération (peignes amortis + passe-tout)
function reverb(x, off) {
  const y = new Float32Array(N);
  for (const d0 of [1687, 1601, 2053, 2251, 1423, 1867]) {
    const d = d0 + off, buf = new Float32Array(d); let j = 0, lp = 0;
    for (let i = 0; i < N; i++) { const o = buf[j]; lp += 0.55 * (o - lp); buf[j] = x[i] + lp * 0.86; y[i] += o / 6; j = (j + 1) % d; }
  }
  for (const d0 of [556, 225, 341]) {
    const d = d0 + off, buf = new Float32Array(d); let j = 0;
    for (let i = 0; i < N; i++) { const o = buf[j], v = y[i] + o * 0.5; buf[j] = v; y[i] = o - v * 0.5; j = (j + 1) % d; }
  }
  return y;
}
const R = [reverb(wet[0], 0), reverb(wet[1], 23)];
let peak = 0; const mix = [0, 1].map((c) => { const o = new Float32Array(N); let hp = 0; for (let i = 0; i < N; i++) { const s = dry[c][i] + R[c][i] * 0.55; hp += 0.004 * (s - hp); o[i] = Math.tanh((s - hp) * 1.15); peak = Math.max(peak, Math.abs(o[i])); } return o; });

const wav = Buffer.alloc(44 + N * 4);
wav.write("RIFF", 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { const fade = Math.min(1, i / 300, (N - i) / (SR * 2.5)); for (const c of [0, 1]) wav.writeInt16LE(Math.round(mix[c][i] / peak * 0.89 * fade * 32767), 44 + i * 4 + c * 2); }
writeFileSync(process.argv[2] ?? "musique.wav", wav);
console.log(`${(N / SR).toFixed(1)} s, crête brute ${peak.toFixed(2)}`);
