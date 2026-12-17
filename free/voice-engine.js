/* 24PCM Swahili syllable voice engine. Shared by the voice studio and the customer app.
   Text -> Swahili words (numbers spelled out) -> syllables -> the artist's recorded syllables joined together. */
(function () {
  const V = "aeiou";
  const PLAIN = ["b", "ch", "d", "dh", "f", "g", "gh", "h", "j", "k", "kh", "l", "m", "n", "ny", "ng'", "p", "r", "s", "sh", "t", "th", "v", "w", "y", "z"];
  const PRENASAL = ["mb", "nd", "ng", "nj", "nz", "mv"];
  const GLIDES = { kw: "aei", tw: "ai", sw: "ai", mw: "aeio", vy: "aeio", bw: "ae", gw: "a", jw: "a", lw: "a" };
  const GLIDE_ON = Object.keys(GLIDES);
  const key = s => s.replace(/'/g, "_");
  const unkey = s => s.replace(/_/g, "'");
  function sections(){
    const cv = list => { const o = []; list.forEach(c => V.split("").forEach(v => o.push(c + v))); return o; };
    return [
      { id: "s1", title: { en: "Vowels and single sounds", sw: "Vokali na sauti moja" }, items: V.split("").concat(["m", "n"]) },
      { id: "s2", title: { en: "Sounds B to GH", sw: "Sauti B hadi GH" }, items: cv(["b", "ch", "d", "dh", "f", "g", "gh", "h"]) },
      { id: "s3", title: { en: "Sounds J to NG'", sw: "Sauti J hadi NG'" }, items: cv(["j", "k", "kh", "l", "m", "n", "ny", "ng'"]) },
      { id: "s4", title: { en: "Sounds P to Z", sw: "Sauti P hadi Z" }, items: cv(["p", "r", "s", "sh", "t", "th", "v", "w", "y", "z"]) },
      { id: "s5", title: { en: "Joined sounds (mb, nd, ng, nj, nz, mv)", sw: "Sauti zilizoungana (mb, nd, ng, nj, nz, mv)" }, items: cv(PRENASAL) },
      { id: "s6", title: { en: "Sounds with W or Y (kwa, mwa, vya...)", sw: "Sauti zenye W au Y (kwa, mwa, vya...)" }, items: [].concat.apply([], GLIDE_ON.map(c => GLIDES[c].split("").map(v => c + v))) }
    ];
  }
  const ALLITEMS = () => [].concat.apply([], sections().map(s => s.items));
  const CORE = () => [].concat.apply([], sections().slice(0, 4).map(s => s.items));
  // ---------- numbers in Swahili ----------
  const U = ["sifuri", "moja", "mbili", "tatu", "nne", "tano", "sita", "saba", "nane", "tisa"];
  const TENS = { 1: "kumi", 2: "ishirini", 3: "thelathini", 4: "arobaini", 5: "hamsini", 6: "sitini", 7: "sabini", 8: "themanini", 9: "tisini" };
  function under100(n){ if (n < 10) return U[n]; const t = Math.floor(n / 10), u = n % 10; return TENS[t] + (u ? " na " + U[u] : ""); }
  function under1000(n){ if (n < 100) return under100(n); const h = Math.floor(n / 100), r = n % 100; return "mia " + U[h] + (r ? " na " + under100(r) : ""); }
  function numWords(n){
    n = Math.floor(n); if (!isFinite(n) || n < 0) return ""; if (n === 0) return "sifuri"; if (n >= 1e12) return String(n).split("").map(d => U[+d]).join(" ");
    const parts = [], bn = Math.floor(n / 1e9), mn = Math.floor((n % 1e9) / 1e6), th = Math.floor((n % 1e6) / 1000), r = n % 1000;
    if (bn) parts.push("bilioni " + under1000(bn));
    if (mn) parts.push("milioni " + under1000(mn));
    if (th) parts.push("elfu " + under1000(th));
    if (r) parts.push(under1000(r));
    return parts.join(" na ");
  }
  function normalize(text){
    let s = String(text || "").replace(/[’‘`´]/g, "'").replace(/\r/g, "");
    s = s.replace(/(\d)[,\u00a0 ](?=\d{3}(\D|$))/g, "$1");
    s = s.replace(/(\d+)\.(\d+)/g, (m, a, b) => numWords(+a) + " nukta " + b.split("").map(d => U[+d]).join(" "));
    s = s.replace(/\d+/g, m => " " + numWords(+m) + " ");
    s = s.replace(/%/g, " asilimia ").replace(/&/g, " na ").replace(/\bkes\b|\bksh\b|\bsh\b\.?/gi, " shilingi ");
    return s.toLowerCase();
  }
  // ---------- text -> tokens ----------
  const ONSETS = ["ng'", "ch", "sh", "th", "dh", "gh", "kh", "ny", "mb", "nd", "ng", "nj", "nz", "mv"].concat(GLIDE_ON).sort((a, b) => b.length - a.length);
  function syllabify(word){
    const w = word, out = []; let i = 0;
    while (i < w.length) {
      const c = w[i];
      if (V.includes(c)) { out.push(c); i++; continue; }
      let m = null;
      for (const on of ONSETS) { if (w.startsWith(on, i)) { const nx = w[i + on.length]; if (nx && V.includes(nx)) { m = on; break; } } }
      if (m) { out.push(m + w[i + m.length]); i += m.length + 1; continue; }
      const nx = w[i + 1];
      if (nx && V.includes(nx)) { out.push(c + nx); i += 2; continue; }
      if (c === "m" || c === "n") { out.push(c); i++; continue; }
      if (/[a-z]/.test(c)) { out.push(c + "u"); i++; continue; }
      i++;
    }
    return out;
  }
  function tokens(text){
    const norm = normalize(text), out = [];
    const re = /([a-z']+)|([.!?…]+)|([,;:\u2014\u2013-])|(\n+)/g; let m;
    while ((m = re.exec(norm))) {
      if (m[1]) { const w = m[1].replace(/^'+|'+$/g, ""); if (!w) continue; const sy = syllabify(w); out.push({ w, syl: sy }); }
      else if (m[2]) out.push({ gap: 520, q: /\?/.test(m[2]) });
      else if (m[3]) out.push({ gap: 260 });
      else if (m[4]) out.push({ gap: 700 });
    }
    return out;
  }
  // ---------- render (natural flow) ----------
  const SR = 24000;
  const TUNE_DEFAULT = { speed: 1, pitch: 0, flow: .7, tone: .6, pause: 1 };
  function fallbackParts(k){
    const m = k.match(/^(.+?)(w|y)?([aeiou])$/);
    if (!m) return null;
    if (GLIDES[m[1]] || m[2]) { return [(m[1].length > 1 && !GLIDE_ON.includes(m[1]) ? m[1] : m[1].slice(0, 1)) + "u", m[3]]; }
    return null;
  }
  // pitch of a recorded sound (Hz), 0 when it has no clear voice (s, sh, f ...)
  const F0C = new WeakMap();
  function f0Of(d){
    if (F0C.has(d)) return F0C.get(d);
    let res = 0;
    const W = 720, minL = Math.round(SR / 400), maxL = Math.round(SR / 70);
    if (d.length > W + maxL + 10) {
      let best = -1, bi = 0;
      for (let i = 0; i + W + maxL < d.length; i += 240) { let e = 0; for (let j = 0; j < W; j += 2) e += d[i + j] * d[i + j]; if (e > best) { best = e; bi = i; } }
      if (best > 1e-4) {
        let e0 = 0; for (let j = 0; j < W; j++) e0 += d[bi + j] * d[bi + j];
        let bc = 0, bl = 0;
        for (let L = minL; L <= maxL; L++) {
          let c = 0, e1 = 0; for (let j = 0; j < W; j += 2) { c += d[bi + j] * d[bi + j + L]; e1 += d[bi + j + L] * d[bi + j + L]; }
          const nc = c / Math.sqrt((e0 / 2) * e1 + 1e-9); if (nc > bc) { bc = nc; bl = L; }
        }
        if (bc > .5 && bl) res = SR / bl;
      }
    }
    F0C.set(d, res); return res;
  }
  const MEDC = new WeakMap();
  function medianF0(bank){
    if (MEDC.has(bank)) return MEDC.get(bank);
    const a = []; for (const k in bank) { const f = f0Of(bank[k]); if (f > 0) a.push(f); }
    a.sort((x, y) => x - y); const m = a.length ? a[Math.floor(a.length / 2)] : 0; MEDC.set(bank, m); return m;
  }
  function resample(x, r){ // r > 1 = higher pitch and shorter
    if (Math.abs(r - 1) < .004) return x;
    const n = Math.max(2, Math.floor((x.length - 1) / r)), o = new Float32Array(n);
    for (let i = 0; i < n; i++) { const p = i * r, k = Math.floor(p), f = p - k; o[i] = x[k] * (1 - f) + (x[k + 1] === undefined ? x[k] : x[k + 1]) * f; }
    return o;
  }
  function stretch(x, target, per){ // change length without changing pitch (WSOLA)
    const L = Math.max(8, Math.round(target)), s = L / x.length;
    if (Math.abs(s - 1) < .03) return x;
    const N = 576, H = N >> 1;
    if (x.length < N * 2) { const o = new Float32Array(L); for (let i = 0; i < L; i++) o[i] = x[Math.min(x.length - 1, Math.floor(i / s))]; return o; }
    const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
    const out = new Float32Array(L + N), D = Math.max(24, Math.min(200, Math.round((per || 160) * .6))); let prev = 0;
    for (let k = 0; k * H < L; k++) {
      const op = k * H; let ip = Math.round(op / s);
      if (k > 0) {
        const nat = prev + H; let bc = -1e9, bp = ip;
        const lo = Math.max(0, ip - D), hi = Math.min(x.length - N, ip + D);
        for (let c = lo; c <= hi; c += 2) { let sum = 0; for (let j = 0; j < N; j += 5) { const a0 = x[nat + j]; if (a0 !== undefined) sum += a0 * x[c + j]; } if (sum > bc) { bc = sum; bp = c; } }
        ip = bp;
      }
      ip = Math.max(0, Math.min(x.length - N, ip));
      for (let j = 0; j < N; j++) out[op + j] += x[ip + j] * win[j];
      prev = ip;
    }
    return out.subarray(0, L);
  }
  function lastSign(a){ return a; }
  function tokensFor(toks){
    // group words into phrases, remember how each phrase ends
    const phr = []; let cur = [];
    toks.forEach(t => { if (t.gap) { phr.push({ words: cur, gap: t.gap, q: !!t.q }); cur = []; } else cur.push(t); });
    phr.push({ words: cur, gap: 0, q: false });
    return phr;
  }
  async function renderAsync(toks, bank, opts){
    const o = Object.assign({}, TUNE_DEFAULT, opts || {});
    const speed = Math.max(.5, Math.min(1.6, +o.speed || 1)), pst = Math.max(-8, Math.min(8, +o.pitch || 0)), flow = Math.max(0, Math.min(1, o.flow)), tone = Math.max(0, Math.min(1, o.tone)), pause = Math.max(.2, Math.min(2.5, +o.pause || 1));
    const med = medianF0(bank), tgt0 = med * Math.pow(2, pst / 12), missing = {};
    const xfBase = Math.round(SR * (.012 + flow * .034)), wGap = Math.round(SR * Math.max(0, .075 * pause * (1 - flow * .75)));
    let acc = new Float32Array(SR * 4), n = 0, cnt = 0;
    const ensure = add => { if (n + add + 4000 > acc.length) { const b = new Float32Array(Math.max(acc.length * 2, n + add + 4000)); b.set(acc.subarray(0, n)); acc = b; } };
    const addSil = ms => { const L = Math.round(SR * ms / 1000); ensure(L); n += L; };
    function join(w, xf){
      ensure(w.length + xf); xf = Math.min(xf, n, w.length >> 1);
      if (xf < 8 || n === 0) { for (let i = 0; i < w.length; i++) acc[n + i] += w[i]; n += w.length; return; }
      // line the waves up (small search) so voiced parts do not clash
      let bo = 0, bc = -1e9; const st = n - xf;
      for (let off = -40; off <= 40; off += 2) { let c = 0, m = Math.min(xf, w.length - Math.max(0, -off)); for (let j = 0; j < m; j += 3) { const a = acc[st + off + j]; if (a !== undefined) c += a * w[j]; } if (c > bc) { bc = c; bo = off; } }
      const base = Math.max(0, st + bo);
      for (let i = 0; i < w.length; i++) {
        let g = 1; if (i < xf) g = Math.sin(.5 * Math.PI * i / xf);
        const idx = base + i;
        if (i < xf) { const fo = Math.cos(.5 * Math.PI * i / xf); acc[idx] = acc[idx] * fo + w[i] * g; } else acc[idx] += w[i];
      }
      n = Math.max(n, base + w.length);
    }
    const phr = tokensFor(toks);
    for (let pi = 0; pi < phr.length; pi++) {
      const ph = phr[pi], syls = [];
      ph.words.forEach((wd, wi) => { wd.syl.forEach((k, idx) => syls.push({ k, wi, last: idx === wd.syl.length - 1, wl: wd.syl.length, idx, pen: idx === wd.syl.length - 2 || (wd.syl.length === 1) })); });
      const tot = syls.length; let wordStart = true, lastW = -1, sc = 0;
      for (const sy of syls) {
        const kk = key(sy.k); let parts = [];
        const b = bank[kk];
        if (b) parts.push({ d: b, sy });
        else { const f = fallbackParts(sy.k); if (f && bank[key(f[0])] && bank[key(f[1])]) { parts.push({ d: bank[key(f[0])], sy: Object.assign({}, sy, { pen: false }) }); parts.push({ d: bank[key(f[1])], sy }); } else { missing[sy.k] = (missing[sy.k] || 0) + 1; continue; } }
        const isNewWord = sy.wi !== lastW; lastW = sy.wi;
        if (isNewWord && n > 0 && sc > 0) { if (wGap > 40) addSil(wGap / SR * 1000); }
        for (const p of parts) {
          const prog = tot > 1 ? sc / (tot - 1) : 0;
          // melody: falls gently over the phrase, small lift on the stressed syllable, drops at the end of a word
          let st = tone * (2.2 - 4.2 * prog + (p.sy.pen ? 1.3 : 0) - (p.sy.last && p.sy.wl > 1 ? .8 : 0));
          if (sc === tot - 1 || (p.sy.last && sc >= tot - 1)) st += tone * (ph.q ? 3.5 : -2.2);
          const f = f0Of(p.d); let r = 1;
          if (f > 0 && tgt0 > 0) r = Math.max(.74, Math.min(1.34, tgt0 * Math.pow(2, st / 12) / f)); else r = Math.pow(2, (pst + st * .6) / 12);
          let dur = .86 / speed * (p.sy.pen ? 1.14 : p.sy.last ? .95 : .9);
          if (sc === tot - 1) dur *= 1.12;
          dur = Math.max(.4, dur);
          let w = resample(p.d, r); w = stretch(w, p.d.length * dur, f > 0 ? SR / (f * r) : 160);
          const gain = (p.sy.pen ? 1.1 : 1) * (sc === tot - 1 ? .92 : 1);
          if (gain !== 1) { const c = new Float32Array(w.length); for (let i = 0; i < w.length; i++) c[i] = w[i] * gain; w = c; }
          const wasGap = isNewWord && wGap > 40 && sc > 0;
          join(w, wasGap ? 0 : (isNewWord ? Math.round(xfBase * .6) : xfBase));
          sc++; if (++cnt % 25 === 0) await new Promise(res => setTimeout(res, 0));
        }
      }
      if (ph.gap) addSil(ph.gap * pause);
    }
    const all = acc.slice(0, n); let pk = 0; for (let i = 0; i < all.length; i++) { const a = Math.abs(all[i]); if (a > pk) pk = a; }
    if (pk > 0) { const g = .89 / pk; for (let i = 0; i < all.length; i++) all[i] *= g; }
    const fi = Math.min(all.length, 240); for (let i = 0; i < fi; i++) { all[i] *= i / fi; all[all.length - 1 - i] *= i / fi; }
    return { data: all, sr: SR, missing };
  }
  function wav(f32, sr){
    const b = new ArrayBuffer(44 + f32.length * 2), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); v.setUint32(4, 36 + f32.length * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, f32.length * 2, true);
    for (let i = 0; i < f32.length; i++) { const s = Math.max(-1, Math.min(1, f32[i])); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
    return new Blob([b], { type: "audio/wav" });
  }
  // ---------- recorded syllable -> trimmed samples ----------
  function trimInfo(d, sr){
    let pk = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; }
    if (pk < 0.004) return null;
    const thr = Math.max(0.01, pk * 0.09), win = Math.round(sr * .005); let s = 0, e = d.length - 1;
    const env = i => { let m = 0; for (let j = i; j < Math.min(d.length, i + win); j++) { const a = Math.abs(d[j]); if (a > m) m = a; } return m; };
    while (s < d.length - win && env(s) < thr) s += win; while (e > win && env(e - win) < thr) e -= win;
    s = Math.max(0, s - Math.round(sr * .008)); e = Math.min(d.length, e + Math.round(sr * .02));
    if (e - s < sr * .04) return null;
    let sum = 0; for (let i = s; i < e; i++) sum += d[i] * d[i];
    const rms = Math.sqrt(sum / (e - s)), g = Math.max(.3, Math.min(5, .12 / Math.max(rms, 1e-4)));
    return { s: +(s / sr).toFixed(4), e: +(e / sr).toFixed(4), g: +g.toFixed(3), pk };
  }
  function cut(buf, info){
    const d = buf.getChannelData(0), sr = buf.sampleRate, s = Math.round(info.s * sr), e = Math.min(d.length, Math.round(info.e * sr)), n = Math.max(1, e - s), o = new Float32Array(n), f = Math.round(sr * .004);
    for (let i = 0; i < n; i++) { let a = d[s + i] * info.g; if (i < f) a *= i / f; if (n - 1 - i < f) a *= (n - 1 - i) / f; o[i] = a; }
    return o;
  }
  function b64ToBuf(b){ const bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a.buffer; }
  async function decodeEntry(ctx, en){ const buf = await ctx.decodeAudioData(b64ToBuf(en.d)); return cut(buf, en); }
  async function decodeBank(syl){
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: SR }), bank = {};
    for (const k of Object.keys(syl)) { try { bank[k] = await decodeEntry(ctx, syl[k]); } catch (e) { /* skip */ } }
    try { ctx.close(); } catch (e) { /* ignore */ }
    return bank;
  }
  window.PCMVoice = { SR, sections, ALLITEMS, CORE, key, unkey, numWords, normalize, syllabify, tokens, renderAsync, TUNE_DEFAULT, wav, trimInfo, cut, decodeEntry, decodeBank, b64ToBuf };
})();
