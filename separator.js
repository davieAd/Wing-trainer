/* Розбір пісні на інструменти (без нейромережі, офлайн).
   Метод: STFT -> розділення гармонічного та ударного (медіанна фільтрація) ->
   вокал/бас/гітари за частотою та положенням у стерео -> зворотне STFT. */
const N = 2048, HOP = 1024, B = N / 2 + 1;
const win = new Float64Array(N);
for (let i = 0; i < N; i++) win[i] = Math.sqrt(0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
const cl = (v, a, b) => v < a ? a : v > b ? b : v;

function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const u = i + k, v = u + h, xr = re[v] * cr - im[v] * ci, xi = re[v] * ci + im[v] * cr;
        re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function med(a, n) {
  for (let i = 1; i < n; i++) { const v = a[i]; let j = i - 1; while (j >= 0 && a[j] > v) { a[j + 1] = a[j]; j--; } a[j + 1] = v; }
  return a[n >> 1];
}

/* Lc, Rc: довжина = N + k*HOP. Повертає 7 масивів тієї ж довжини. */
function sep(Lc, Rc, sr) {
  const n = Lc.length, F = Math.floor((n - N) / HOP) + 1, S = F * B;
  const xlr = new Float32Array(S), xli = new Float32Array(S), xrr = new Float32Array(S), xri = new Float32Array(S), mag = new Float32Array(S), cen = new Float32Array(S);
  const re = new Float64Array(N), im = new Float64Array(N), re2 = new Float64Array(N), im2 = new Float64Array(N);
  for (let f = 0; f < F; f++) {
    const p = f * HOP;
    for (let i = 0; i < N; i++) { re[i] = Lc[p + i] * win[i]; im[i] = 0; re2[i] = Rc[p + i] * win[i]; im2[i] = 0; }
    fft(re, im, false); fft(re2, im2, false);
    for (let b = 0; b < B; b++) {
      const k = f * B + b;
      xlr[k] = re[b]; xli[k] = im[b]; xrr[k] = re2[b]; xri[k] = im2[b];
      mag[k] = 0.5 * Math.hypot(re[b] + re2[b], im[b] + im2[b]);
      const dl = Math.hypot(re[b] - re2[b], im[b] - im2[b]), sa = Math.hypot(re[b], im[b]) + Math.hypot(re2[b], im2[b]);
      cen[k] = 1 - dl / (sa + 1e-9);
    }
  }
  const Hh = new Float32Array(S), Pp = new Float32Array(S), tmp = new Float32Array(17);
  for (let f = 0; f < F; f++) for (let b = 0; b < B; b++) {
    let c = 0;
    for (let d = -4; d <= 4; d++) { const ff = f + d; if (ff >= 0 && ff < F) tmp[c++] = mag[ff * B + b]; }
    Hh[f * B + b] = med(tmp, c);
  }
  for (let f = 0; f < F; f++) for (let b = 0; b < B; b++) {
    let c = 0;
    for (let d = -8; d <= 8; d++) { const bb = b + d; if (bb >= 0 && bb < B) tmp[c++] = mag[f * B + bb]; }
    Pp[f * B + b] = med(tmp, c);
  }
  const O = []; for (let i = 0; i < 7; i++) O.push(new Float32Array(n));   // voc,bas,kick,snr,hat,otL,otR
  const Zr = new Float64Array(N), Zi = new Float64Array(N);
  const spec = Array.from({ length: 7 }, () => ({ r: new Float64Array(B), i: new Float64Array(B) }));
  function pack(A, Bs, o, p) {
    for (let b = 0; b < B; b++) { Zr[b] = A.r[b] - Bs.i[b]; Zi[b] = A.i[b] + Bs.r[b]; }
    for (let b = 1; b < N / 2; b++) { Zr[N - b] = A.r[b] + Bs.i[b]; Zi[N - b] = -A.i[b] + Bs.r[b]; }
    fft(Zr, Zi, true);
    const oa = o[0], ob = o[1];
    for (let i = 0; i < N; i++) { oa[p + i] += Zr[i] / N * win[i]; if (ob) ob[p + i] += Zi[i] / N * win[i]; }
  }
  const zero = { r: new Float64Array(B), i: new Float64Array(B) };
  for (let f = 0; f < F; f++) {
    for (let b = 0; b < B; b++) {
      const k = f * B + b, fr = b * sr / N, h = Hh[k], p = Pp[k], s = h * h + p * p + 1e-12, mh = h * h / s, mp = p * p / s;
      const wb = fr < 120 ? 1 : fr > 260 ? 0 : (260 - fr) / 140;
      const bd = fr < 150 ? fr / 150 : fr > 8000 ? Math.max(0, 1 - (fr - 8000) / 3000) : 1;
      const wv = cl((cen[k] - 0.6) / 0.3, 0, 1) * bd;
      const mv = mh * (1 - wb) * wv, mb = mh * wb, mo = mh * (1 - wb) * (1 - wv);
      const wk = fr < 120 ? 1 : fr > 220 ? 0 : (220 - fr) / 100, wh = fr > 6000 ? 1 : fr < 4000 ? 0 : (fr - 4000) / 2000, ws = Math.max(0, 1 - wk - wh);
      const mr = 0.5 * (xlr[k] + xrr[k]), mi = 0.5 * (xli[k] + xri[k]);
      const m = [mv, mb, mp * wk, mp * ws, mp * wh];
      for (let j = 0; j < 5; j++) { spec[j].r[b] = mr * m[j]; spec[j].i[b] = mi * m[j]; }
      spec[5].r[b] = xlr[k] * mo; spec[5].i[b] = xli[k] * mo;
      spec[6].r[b] = xrr[k] * mo; spec[6].i[b] = xri[k] * mo;
    }
    const p = f * HOP;
    pack(spec[0], spec[1], [O[0], O[1]], p);
    pack(spec[2], spec[3], [O[2], O[3]], p);
    pack(spec[4], spec[5], [O[4], O[5]], p);
    pack(spec[6], zero, [O[6]], p);
  }
  return O;
}

function run(L, R, sr, progress) {
  const T = L.length, names = ["voc", "bas", "kick", "snr", "hat", "otL", "otR"], out = {};
  names.forEach(k => out[k] = new Float32Array(T));
  const SEG = Math.floor(sr * 20), CTX = Math.floor(sr * 1.5);
  for (let s = 0; s < T; s += SEG) {
    const e0 = Math.min(T, s + SEG), a = Math.max(0, s - CTX), b = Math.min(T, e0 + CTX), len = b - a;
    const tot = Math.max(N, Math.ceil((HOP + len - N) / HOP) * HOP + N);
    const Lc = new Float32Array(tot), Rc = new Float32Array(tot);
    Lc.set(L.subarray(a, b), HOP); Rc.set(R.subarray(a, b), HOP);
    const o = sep(Lc, Rc, sr), off = HOP + (s - a);
    names.forEach((k, i) => out[k].set(o[i].subarray(off, off + (e0 - s)), s));
    progress && progress(e0 / T * 100);
  }
  return out;
}

if (typeof onmessage !== "undefined" || typeof self !== "undefined" && typeof WorkerGlobalScope !== "undefined") {
  onmessage = e => {
    const { L, R, sr } = e.data;
    const out = run(L, R, sr, p => postMessage({ p }));
    out.done = 1;
    postMessage(out, ["voc", "bas", "kick", "snr", "hat", "otL", "otR"].map(k => out[k].buffer));
  };
}
if (typeof module !== "undefined") module.exports = { run };
