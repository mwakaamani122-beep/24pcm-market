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
      else if (m[2]) out.push({ gap: 520 });
      else if (m[3]) out.push({ gap: 260 });
      else if (m[4]) out.push({ gap: 700 });
    }
    return out;
  }
  // ---------- render ----------
  const SR = 24000;
  function fallbackParts(k){
    const m = k.match(/^(.+?)(w|y)?([aeiou])$/);
    if (!m) return null;
    const on = m[1] + (m[2] || ""), vo = m[3];
    if (GLIDES[m[1]] || m[2]) { return [(m[1].length > 1 && !GLIDE_ON.includes(m[1]) ? m[1] : m[1].slice(0, 1)) + "u", vo]; }
    return null;
  }
  function render(toks, bank, opts){
    opts = opts || {};
    const wordGap = Math.round(SR * (opts.wordGap == null ? .09 : opts.wordGap)), gapScale = opts.gapScale == null ? 1 : opts.gapScale, xf = Math.round(SR * .006);
    const chunks = [], missing = {}; let total = 0;
    const push = a => { chunks.push(a); total += a.length; };
    const silence = ms => new Float32Array(Math.round(SR * ms / 1000 * gapScale));
    let first = true;
    for (const t of toks) {
      if (t.gap) { push(silence(t.gap)); first = true; continue; }
      if (!first) push(new Float32Array(wordGap)); first = false;
      const sy = t.syl, pen = sy.length - 2;
      let parts = [];
      sy.forEach((k, idx) => {
        const kk = key(k); let b = bank[kk];
        if (b) parts.push({ d: b, st: idx === pen });
        else { const f = fallbackParts(k); if (f && bank[key(f[0])] && bank[key(f[1])]) { parts.push({ d: bank[key(f[0])], st: false }); parts.push({ d: bank[key(f[1])], st: idx === pen }); } else missing[k] = (missing[k] || 0) + 1; }
      });
      if (!parts.length) continue;
      let len = 0; parts.forEach((p, i) => len += p.d.length - (i ? xf : 0));
      const w = new Float32Array(Math.max(len, 1)); let o = 0;
      parts.forEach((p, i) => {
        const g = p.st ? 1.12 : 1, d = p.d, last = i === parts.length - 1, st = i ? o - xf : 0;
        for (let j = 0; j < d.length; j++) {
          let a = d[j] * g;
          if (i && j < xf) a *= j / xf;
          if (!last && j >= d.length - xf) a *= (d.length - 1 - j) / xf;
          const idx = st + j; if (idx >= 0 && idx < w.length) w[idx] += a;
        }
        o = st + d.length;
      });
      push(w);
    }
    const all = new Float32Array(total); let p = 0; chunks.forEach(c => { all.set(c, p); p += c.length; });
    let pk = 0; for (let i = 0; i < all.length; i++) { const a = Math.abs(all[i]); if (a > pk) pk = a; } if (pk > 0) { const g = .89 / pk; for (let i = 0; i < all.length; i++) all[i] *= g; }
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
  window.PCMVoice = { SR, sections, ALLITEMS, CORE, key, unkey, numWords, normalize, syllabify, tokens, render, wav, trimInfo, cut, decodeEntry, decodeBank, b64ToBuf };
})();
