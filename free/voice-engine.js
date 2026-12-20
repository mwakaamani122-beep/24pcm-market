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
  // ---------- Swahili text rules: lexicon, times, dates, money, maths ----------
  const MONTHS = ["Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"];
  const LEXRAW = {
    // places and names that need a Swahili reading
    "dar": "dari", "es": "esi", "eldoret": "eldoreti", "kakamega": "kakamega", "nyeri": "nyeri",
    // borrowed words written in English spelling
    "computer": "kompyuta", "laptop": "laptopu", "internet": "intaneti", "wifi": "waifai", "wi": "wai", "fi": "fai", "whatsapp": "wotsapu", "facebook": "feisibuku", "instagram": "instagramu",
    "tiktok": "tiktoki", "youtube": "yutyubu", "google": "gugo", "gmail": "jimeli", "email": "imeli", "online": "onlaini", "offline": "oflaini", "phone": "foni", "smartphone": "simafoni",
    "tv": "tivii", "sms": "esiemesi", "usb": "yuesibii", "atm": "eitiemu", "pin": "pini", "password": "pasiwedi", "mpesa": "emupesa", "airtel": "eatel", "safaricom": "safarikomu",
    "ok": "okei", "okay": "okei", "hello": "halo", "hi": "hai", "bye": "bai", "sorry": "sori", "boss": "bosi", "team": "timu", "manager": "meneja", "office": "ofisi", "bank": "benki",
    "app": "apu", "link": "linki", "video": "video", "photo": "foto", "selfie": "selfi", "like": "laiki", "share": "sheya", "post": "posti", "chat": "chati", "download": "daunlodi", "upload": "aploudi",
    "monday": "jumatatu", "tuesday": "jumanne", "wednesday": "jumatano", "thursday": "alhamisi", "friday": "ijumaa", "saturday": "jumamosi", "sunday": "jumapili",
    "january": "januari", "february": "februari", "march": "machi", "april": "aprili", "may": "mei", "june": "juni", "july": "julai", "august": "agosti", "september": "septemba", "october": "oktoba", "november": "novemba", "december": "desemba",
    "kes": "shilingi", "ksh": "shilingi", "dollar": "dola", "dollars": "dola", "usd": "dola", "eur": "yuro", "euro": "yuro", "pounds": "pauni", "pound": "pauni", "bw": "bwana", "dkt": "daktari", "mh": "mheshimiwa", "prof": "profesa"
  };
  const LEX = Object.freeze(LEXRAW);
  function pad2(n){ return n < 10 ? "0" + n : "" + n; }
  function swHourWords(h24){ const sh = ((h24 + 5) % 12) + 1; return "saa " + numWords(sh); }
  function dayPart(h24){ if (h24 >= 5 && h24 < 6) return " alfajiri"; if (h24 >= 6 && h24 < 12) return " asubuhi"; if (h24 >= 12 && h24 < 15) return " mchana"; if (h24 >= 15 && h24 < 18) return " alasiri"; if (h24 >= 18 && h24 < 19) return " jioni"; return " usiku"; }
  function timeWords(h, m, ap){
    let h24 = h; if (ap) { ap = ap.toLowerCase(); if (ap === "pm" && h < 12) h24 = h + 12; if (ap === "am" && h === 12) h24 = 0; }
    if (h24 > 23 || m > 59) return null;
    const part = (ap || h24 >= 13 || h24 === 0) ? dayPart(h24) : "";
    if (m === 0) return " " + swHourWords(h24) + part + " ";
    if (m === 30) return " " + swHourWords(h24) + " na nusu" + part + " ";
    if (m === 15) return " " + swHourWords(h24) + " na robo" + part + " ";
    if (m === 45) return " " + swHourWords((h24 + 1) % 24) + " kasoro robo" + part + " ";
    if (m < 30) return " " + swHourWords(h24) + " na dakika " + numWords(m) + part + " ";
    return " " + swHourWords((h24 + 1) % 24) + " kasoro dakika " + numWords(60 - m) + part + " ";
  }
  function digitsWords(d){ return " " + d.replace(/\D/g, "").split("").map(x => U[+x]).join(" ") + " "; }
  function normalize(text){
    let s = String(text || "").replace(/[’‘`´]/g, "'").replace(/\r/g, "");
    // phone numbers read digit by digit
    s = s.replace(/(\+254|\b0)[\s-]?(\d{3})[\s-]?(\d{3})[\s-]?(\d{3})\b/g, (m, a, b, c, d) => digitsWords((a === "0" ? "0" : "0") + b + c + d));
    // times 3:30, 15:45, 7:30 am
    s = s.replace(/\b(?:saa\s+)?(\d{1,2}):(\d{2})\s*(am|pm|AM|PM)?/gi, (m, h, mi, ap) => timeWords(+h, +mi, ap) || m);
    // dates 17/12/2026
    s = s.replace(/\b(?:tarehe\s+)?(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/gi, (m, d, mo, y) => (+mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31) ? " tarehe " + numWords(+d) + " " + MONTHS[+mo - 1].toLowerCase() + ", mwaka " + numWords(+y) + " " : m);
    // money
    s = s.replace(/\b(kes|ksh|sh)\.?\s*(\d[\d,]*)\s?\/[=-]/gi, "$1 $2").replace(/(\d[\d,]*)\s?\/[=-]/g, " shilingi $1 ").replace(/\$\s?(\d[\d,.]*)/g, " dola $1 ").replace(/€\s?(\d[\d,.]*)/g, " yuro $1 ").replace(/£\s?(\d[\d,.]*)/g, " pauni $1 ");
    // fractions and maths
    s = s.replace(/\b1\/2\b/g, " nusu ").replace(/\b1\/4\b/g, " robo ").replace(/\b3\/4\b/g, " robo tatu ");
    s = s.replace(/(\d)\s*[×x*]\s*(\d)/g, "$1 mara $2").replace(/(\d)\s*÷\s*(\d)/g, "$1 gawanya kwa $2").replace(/(\d)\s+\/\s+(\d)/g, "$1 gawanya kwa $2");
    s = s.replace(/(\d)\s*\+\s*(\d)/g, "$1 jumlisha $2").replace(/(\d)\s+[-\u2013]\s+(\d)/g, "$1 toa $2").replace(/(\d)\s*=\s*(\d)/g, "$1 ni $2");
    s = s.replace(/(^|[\s(])-(\d)/g, "$1 hasi $2");
    s = s.replace(/(\d)[,\u00a0 ](?=\d{3}(\D|$))/g, "$1");
    s = s.replace(/(\d+)\.(\d+)/g, (m, a, b) => numWords(+a) + " nukta " + b.split("").map(d => U[+d]).join(" "));
    s = s.replace(/\d+/g, m => " " + numWords(+m) + " ");
    s = s.replace(/%/g, " asilimia ").replace(/&/g, " na ").replace(/\bkes\b|\bksh\b|\bsh\b\.?/gi, " shilingi ");
    return s.toLowerCase();
  }
  // ---------- text -> tokens ----------
  const ONSETS = ["ng'", "ch", "sh", "th", "dh", "gh", "kh", "ny", "mb", "nd", "ng", "nj", "nz", "mv"].concat(GLIDE_ON).sort((a, b) => b.length - a.length);
  function syllabify(word){
    const w = word, out = []; out.ep = []; let i = 0;
    while (i < w.length) {
      const c = w[i];
      if (V.includes(c)) { out.push(c); i++; continue; }
      let m = null;
      for (const on of ONSETS) { if (w.startsWith(on, i)) { const nx = w[i + on.length]; if (nx && V.includes(nx)) { m = on; break; } } }
      if (m) { out.push(m + w[i + m.length]); i += m.length + 1; continue; }
      const nx = w[i + 1];
      if (nx && V.includes(nx)) { out.push(c + nx); i += 2; continue; }
      if (c === "m" || c === "n") { out.push(c); i++; continue; }
      if (/[a-z]/.test(c)) { out.ep.push(out.length); out.push(c + "u"); i++; continue; }
      i++;
    }
    return out;
  }
  // ---------- understanding sentences ----------
  const SET = s => { const o = Object.create(null); s.split(/\s+/).forEach(w => { if (w) o[w] = 1; }); return o; };
  const WH = SET("nani nini wapi lini vipi gani lipi yupi upi kipi zipi ngapi mbona kwanini");
  const KNOWV = SET("unajua mnajua anajua wanajua unafahamu mnafahamu ujue sijui");
  const POLITE = SET("tafadhali naomba ningependa tungependa nakuomba tunaomba nisamehe nisaidie tusaidie ungependa");
  const GREET = SET("habari hujambo hamjambo hajambo shikamoo marahaba salamu salaam karibu karibuni kwaheri hodi mambo poa halo hai tutaonana asante lala usiku safari alamsiki");
  const IMPER = SET("njoo nenda kaa simama fungua funga sikiliza angalia tazama soma andika sema subiri toka ingia chukua leta weka pika kimbia acha ondoka rudi shika tulia keti amka lala kula kunywa ondoa peleka nipe nipatie nipigie twende haya kamata fanya jaribu anza maliza endelea pita panda shuka kuja nyamaza tembea ruka cheza imba lipa wahi tafuta onyesha eleza jibu uliza taja hesabu ongeza toa gawanya");
  const GREETQ = SET("habari hujambo hamjambo hajambo mambo vipi poa salamu salaam shikamoo");
  const SURP = SET("kumbe lo ala jamani aisee ajabu haiwezekani ah oh wow ewe yaani hakika");
  const SADW = SET("nimekumisi ninakumisi kumisi huzuni huzunika nimehuzunika nimekumiss ninakumiss kumiss nimekukosa nakukosa ninakukosa amefariki marehemu rambirambi machozi nalia analia nililia inasikitisha nasikitika nimesikitika nimeumia tumempoteza kifo msiba mateso hasara");
  const HAPW = SET("hongera furaha nimefurahi nafurahi tunafurahi ninafurahi ushindi tumeshinda nimeshinda baraka sherehe harusi shangwe vifijo nashukuru tunashukuru mafanikio tumefanikiwa tabasamu");
  const CLITIC = SET("na ya wa la za cha vya kwa pa ni si au");
  const TAGW = { sad: "sad", huzuni: "sad", happy: "happy", furaha: "happy", surprise: "surprise", mshangao: "surprise", calm: "calm", tulivu: "calm" };
  function classify(words, term, tag, raw){
    const m = { type: "statement", kind: null, mood: "neutral", polite: false, trail: false };
    const n = words.length, f = words[0] || "", has = (set) => words.some(w => set[w]);
    const wl = words.join(" ");
    m.polite = has(POLITE) || /\bunaweza\b|\bungeweza\b/.test(wl);
    const q = /\?/.test(term);
    let isQ = q;
    if (!q && !term && n <= 7 && n >= 1) { if (f === "je" || WH[f] || /\bkwa nini$/.test(wl) || WH[words[n - 1]]) isQ = true; }
    if (!q && term && f === "je" && !/[.!]/.test(term)) isQ = true;
    if (isQ && GREETQ[f] && n <= 4) { m.type = "greeting"; m.kind = "yn"; m.q = true; }
    else if (isQ) {
      m.type = "question";
      let whAt = -1; words.forEach((w, i) => { if (whAt < 0 && (WH[w] || (w === "nini" && words[i - 1] === "kwa"))) whAt = i; });
      if (f === "je") m.kind = "yn";
      else if (/(\bsivyo|\bsiyo|\bau|\beh|\bama hapana)$/.test(wl)) m.kind = "yn";
      else if (whAt >= 0) { const prev = words.slice(Math.max(0, whAt - 2), whAt); m.kind = prev.some(w => KNOWV[w]) ? "yn" : "wh"; }
      else m.kind = "yn";
    } else if (n <= 7 && (GREET[f] || (f === "usiku" && words[1] === "mwema") || (f === "lala" && words[1] === "salama"))) m.type = "greeting";
    else if (has(POLITE)) m.type = "request";
    else if (IMPER[f] || /^usi[a-z]{3,}/.test(f)) m.type = "command";
    else if (/!/.test(term)) m.type = "exclamation";
    if (/\.\.\.|…/.test(term)) m.trail = true;
    if (/!/.test(term) && m.type === "greeting") m.excl = true;
    // feelings
    if (SURP[f] || /\bmungu wangu\b/.test(wl)) m.mood = "surprise";
    else if (has(SADW) || /\bpole sana\b|\bkwa bahati mbaya\b|\bsiwezi tena\b|\bmoyo wangu unauma\b|\bkata tamaa\b/.test(wl)) m.mood = "sad";
    else if (has(HAPW) || /\basante sana\b|\bsafi sana\b|\bheri ya\b|\bmwaka mpya\b/.test(wl)) m.mood = "happy";
    if (tag) m.mood = tag === "calm" ? "neutral" : tag;
    return m;
  }
  const BRK = "\u2039", BRK2 = "\u203a";
  function splitSentences(text){
    let s = String(text || "").replace(/\r/g, "").replace(/[’‘`´]/g, "'").replace(/["“”«»]/g, " ");
    s = s.replace(/(\d)\.(?=\d)/g, "$1\u0001").replace(/\b(Bw|Bi|Dkt|Mh|Prof|Dk|Mst)\./g, "$1\u0002");
    const out = [], re = /([^.!?\u2026\n]+)([.!?\u2026]+|\n+|$)/g; let m;
    while ((m = re.exec(s))) {
      let body = m[1].replace(/\u0001/g, ".").replace(/\u0002/g, ""), term = m[2] || "";
      if (!body.trim()) { if (!m[0]) re.lastIndex++; continue; }
      if (/^\n/.test(term)) term = "";
      out.push({ body, term });
      if (m[0] === "") re.lastIndex++;
    }
    return out;
  }
  function prepBody(body){
    let tag = null;
    body = body.replace(/\[([a-z]+)\]/gi, (mm, t) => { const k = TAGW[t.toLowerCase()]; if (k) { tag = k; return " "; } return " "; });
    body = body.replace(/\*([^*]+)\*/g, (mm, w) => " " + BRK + w + BRK2 + " ");
    const letters = body.replace(/[^A-Za-z]/g, ""), up = letters.replace(/[^A-Z]/g, "");
    if (letters.length > 8 && up.length / letters.length < .6) body = body.replace(/\b[A-Z]{2,}\b/g, w => LEX[w.toLowerCase()] ? w : BRK + w + BRK2);
    return { body, tag };
  }
  function tokens(text){
    const out = [], sents = splitSentences(text);
    sents.forEach((sn, si) => {
      const pb = prepBody(sn.body), norm = normalize(pb.body), words = [];
      const re = /([a-z']+)|([\u2039\u203a])|([,;:\u2014\u2013-])|(\n+)/g; let m, em = false; const items = [];
      while ((m = re.exec(norm))) {
        if (m[1]) { const w = m[1].replace(/^'+|'+$/g, ""); if (!w) continue; let rep = LEX[w]; if (!rep && /miss/.test(w)) rep = w.replace(/miss/g, "misi");
          (rep ? rep.split(" ") : [w]).forEach(x => { words.push(x); items.push({ w: x, syl: syllabify(x), em }); }); }
        else if (m[2]) em = m[2] === BRK;
        else if (m[3]) items.push({ gap: m[3] === ":" || m[3] === ";" ? 300 : 260, comma: true });
        else if (m[4]) items.push({ gap: 400, comma: true });
      }
      if (!words.length) return;
      const meta = classify(words, sn.term, pb.tag, sn.body);
      // join function words to the word that follows them
      for (let i = 0; i < items.length; i++) { const it = items[i]; if (it.w) { it.m = meta; const nx = items[i + 1]; if (CLITIC[it.w] && nx && nx.w && !it.em) it.cl = true; } else if (it.gap) it.m = meta; }
      // do not leave a pause at the very end of the sentence from a trailing comma
      while (items.length && items[items.length - 1].gap) items.pop();
      items.forEach(x => out.push(x));
      const t = sn.term, gap = /\u2026|\.\.\./.test(t) ? 700 : /\?/.test(t) ? 560 : /!/.test(t) ? 480 : t ? 520 : 650;
      out.push({ gap, end: true, q: /\?/.test(t), m: meta });
    });
    return out;
  }
  function describe(text){
    return splitSentences(text).map(sn => {
      const t = tokens(sn.body + sn.term), w = t.filter(x => x.w), m = w.length ? w[0].m : null;
      return m ? { text: sn.body.trim() + sn.term, type: m.type, kind: m.kind, mood: m.mood, polite: m.polite, emphasis: w.filter(x => x.em).map(x => x.w) } : null;
    }).filter(Boolean);
  }
  // ---------- render (natural flow) ----------
  const SR = 24000;
  const TUNE_DEFAULT = { speed: 1, pitch: 0, flow: .85, tone: .25, pause: 1, stress: .5, feel: .6 };
  // document id for a recorded clip: the key itself, so two different keys can never clash
  function clipId(k){ return "x_" + String(k).replace(/ /g, "_").replace(/'/g, "-"); }
  // every phrase of the text that could be a recorded clip (used to download only the clips that are needed)
  function neededKeys(text, have){
    const out = {}, tk = tokens(String(text || "")); let cur = [];
    const flush = () => { for (let i = 0; i < cur.length; i++) for (let L = 1; L <= 16 && i + L <= cur.length; L++) { const k = cur.slice(i, i + L).join(" "); if (have(k)) out[k] = 1; } cur = []; };
    tk.forEach(x => { if (x.gap) flush(); else if (x.w) cur.push(x.w); }); flush();
    return Object.keys(out);
  }
  function extKey(text){ return tokens(String(text || "")).filter(x => x.w).map(x => x.w).join(" "); }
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
    const a = [], nf = Math.min(6, Math.floor((d.length - 1200) / 360) + 1);
    if (nf > 0) { const stp = nf > 1 ? (d.length - 1200) / (nf - 1) : 0; for (let i = 0; i < nf; i++) { const f = f0Frame(d, Math.round(i * stp)); if (f > 0) a.push(f); } }
    if (a.length) { a.sort((x, y) => x - y); const m = a[a.length >> 1]; F0C.set(d, m); return m; }
    return f0Old(d);
  }
  function f0Old(d){
    let res = 0;
    const W = 720, minL = Math.round(SR / 400), maxL = Math.round(SR / 70);
    if (d.length > W + maxL + 10) {
      let best = -1, bi = 0;
      for (let i = 0; i + W + maxL < d.length; i += 240) { let e = 0; for (let j = 0; j < W; j += 2) e += d[i + j] * d[i + j]; if (e > best) { best = e; bi = i; } }
      if (best > 1e-4) {
        let e0 = 0; for (let j = 0; j < W; j++) e0 += d[bi + j] * d[bi + j];
        const nc = new Float32Array(maxL + 2); let bc = 0;
        for (let L = minL; L <= maxL; L++) {
          let c = 0, e1 = 0; for (let j = 0; j < W; j += 2) { c += d[bi + j] * d[bi + j + L]; e1 += d[bi + j + L] * d[bi + j + L]; }
          nc[L] = c / Math.sqrt((e0 / 2) * e1 + 1e-9); if (nc[L] > bc) bc = nc[L];
        }
        let bl = 0;
        for (let L = minL + 1; L < maxL; L++) if (nc[L] >= bc * .9 && nc[L] >= nc[L - 1] && nc[L] >= nc[L + 1]) { bl = L; break; }
        if (bc > .5 && bl) res = SR / bl;
      }
    }
    F0C.set(d, res); return res;
  }
  function f0Fix(f, med){ if (f > 0 && med > 0) { while (f > med * 1.55) f /= 2; while (f < med / 1.55) f *= 2; } return f; }
  const MEDC = new WeakMap();
  function medianF0(bank){
    if (MEDC.has(bank)) return MEDC.get(bank);
    const a = []; for (const k in bank) { if (k[0] === "~") continue; const f = f0Of(bank[k]); if (f > 0) a.push(f); }
    a.sort((x, y) => x - y); const m = a.length ? a[Math.floor(a.length / 2)] : 0; MEDC.set(bank, m); return m;
  }

  // ---------- learning how the artist speaks (pitch curve of a whole recorded sentence) ----------
  function f0Frame(d, bi){
    const W = 720, minL = Math.round(SR / 400), maxL = Math.round(SR / 70); if (bi + W + maxL >= d.length) return 0;
    let e0 = 0; for (let j = 0; j < W; j++) e0 += d[bi + j] * d[bi + j];
    if (e0 / W < 4e-5) return 0;
    const nc = new Float32Array(maxL + 2); let bc = 0;
    for (let L = minL; L <= maxL; L++) { let c = 0, e1 = 0; for (let j = 0; j < W; j += 2) { c += d[bi + j] * d[bi + j + L]; e1 += d[bi + j + L] * d[bi + j + L]; } nc[L] = c / Math.sqrt((e0 / 2) * e1 + 1e-9); if (nc[L] > bc) bc = nc[L]; }
    if (bc < .55) return 0;
    for (let L = minL + 1; L < maxL; L++) if (nc[L] >= bc * .9 && nc[L] >= nc[L - 1] && nc[L] >= nc[L + 1]) return SR / L;
    return 0;
  }
  const medOf = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
  function styleFeatures(d, nsyl){
    const fr = []; for (let i = 0; i + 720 < d.length; i += 240) { const f = f0Frame(d, i); if (f > 0) fr.push(f); }
    if (fr.length < 14) return null;
    const m = medOf(fr), st = fr.map(f => 12 * Math.log2(f / m)), n = st.length, seg = (a, b) => medOf(st.slice(Math.floor(n * a), Math.max(Math.floor(n * a) + 1, Math.floor(n * b))));
    const mid = seg(.3, .7); let sd = 0; st.forEach(x => { sd += x * x; }); sd = Math.sqrt(sd / n);
    return { med: m, end: seg(.85, 1) - mid, start: seg(0, .18) - mid, range: sd, rate: nsyl / (d.length / SR) };
  }
  // many lines -> one table per sentence type (needs a few lines of each type to be trusted)
  function learnStyle(rows){
    const ok = rows.filter(r => r && r.f), gm = medOf(ok.map(r => r.f.med)), gr = medOf(ok.map(r => r.f.rate)), gs = medOf(ok.map(r => r.f.range)), by = {};
    ok.forEach(r => { (by[r.key] = by[r.key] || []).push(r.f); });
    const out = {};
    Object.keys(by).forEach(k => { const a = by[k], av = fn => a.reduce((s, x) => s + fn(x), 0) / a.length;
      out[k] = { n: a.length, base: +(12 * Math.log2(medOf(a.map(x => x.med)) / gm)).toFixed(2), end: +av(x => x.end).toFixed(2), start: +av(x => x.start).toFixed(2), rr: +Math.max(.6, Math.min(1.8, av(x => x.range) / (gs || 1))).toFixed(2), sp: +Math.max(.8, Math.min(1.25, av(x => x.rate) / (gr || 1))).toFixed(2) }; });
    return out;
  }
  function styleKey(m){ if (!m) return ""; if (m.mood && m.mood !== "neutral") return m.mood; return m.type === "question" ? "question-" + m.kind : m.type; }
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
    // group words into clauses; remember how each clause ends and what the sentence is
    const phr = []; let cur = [];
    toks.forEach(t => { if (t.gap) { const m = t.m || (cur[0] && cur[0].m) || null; phr.push({ words: cur, gap: t.gap, q: !!t.q, end: !!t.end, m }); cur = []; } else cur.push(t); });
    if (cur.length) phr.push({ words: cur, gap: 0, q: false, end: true, m: cur[0].m || null });
    return phr;
  }
  function profile(m, style){
    const P = { base: 0, range: 1, speed: 1, gain: 1, end: -1.8, start: 0, pause: 1 };
    if (!m) return P;
    if (m.type === "question") { if (m.kind === "wh") { P.end = -.4; P.start = 1.4; P.range = 1.1; } else { P.end = 3.4; P.range = 1.1; } if (m.polite) { P.end *= .7; P.speed = .96; P.gain = .96; } }
    else if (m.type === "exclamation") { P.base = .8; P.range = 1.5; P.gain = 1.08; P.speed = 1.05; P.end = -1; }
    else if (m.type === "command") { P.range = .8; P.gain = 1.06; P.speed = 1.03; P.end = -2.4; P.pause = .85; }
    else if (m.type === "request") { P.base = .3; P.range = .9; P.gain = .95; P.speed = .96; P.end = .8; }
    else if (m.type === "greeting") { P.base = .8; P.range = 1.2; P.end = m.q ? 1.6 : .4; P.speed = .98; }
    if (m.mood === "surprise") { P.base += 1.5; P.range *= 1.4; P.start += 1.5; P.gain *= 1.04; if (m.type !== "question" || m.kind !== "wh") P.end = Math.max(P.end, 2.2); }
    else if (m.mood === "sad") { P.base -= 1.4; P.range *= .5; P.speed *= .88; P.gain *= .9; P.end = -2.6; P.pause *= 1.3; }
    else if (m.mood === "happy") { P.base += 1; P.range *= 1.3; P.speed *= 1.04; P.gain *= 1.04; P.end = Math.max(P.end, .3); }
    const learn = S => { if (!S || S.n < 3) return; const w = S.n / (S.n + 4), K = 1 / .6;
      P.base = P.base * (1 - w) + S.base * K * w; P.end = P.end * (1 - w) + Math.max(-6, Math.min(6, S.end)) * K * w; P.start = P.start * (1 - w) + Math.max(-3, Math.min(5, S.start)) * K * w;
      P.range = P.range * (1 - w) + S.rr * w; P.speed = P.speed * (1 - w) + S.sp * w; };
    if (style) { const base = m.type === "question" ? "question-" + m.kind : m.type; learn(style[base]); if (m.mood && m.mood !== "neutral") learn(style[m.mood]); }
    if (m.trail) { P.end = -.6; P.pause *= 1.25; }
    P.base = Math.max(-1.5, Math.min(1.5, P.base)); P.start = Math.max(-2, Math.min(2.5, P.start)); P.end = Math.max(-3, Math.min(3.8, P.end)); P.range = Math.max(.5, Math.min(1.5, P.range));
    return P;
  }
  async function renderAsync(toks, bank, opts){
    const o = Object.assign({}, TUNE_DEFAULT, opts || {});
    const feel = Math.max(0, Math.min(1.5, +o.feel == null || isNaN(+o.feel) ? .6 : +o.feel)), speed = Math.max(.5, Math.min(1.6, +o.speed || 1)), pst = Math.max(-8, Math.min(8, +o.pitch || 0)), flow = Math.max(0, Math.min(1, o.flow)), tone = Math.max(0, Math.min(1, o.tone)), pause = Math.max(.2, Math.min(2.5, +o.pause || 1));
    const med = medianF0(bank), tgt0 = med * Math.pow(2, pst / 12), missing = {};
    const xfBase = Math.round(SR * (.02 + flow * .05)), wGap = Math.round(SR * Math.max(0, .075 * pause * (1 - flow * .75)));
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
    const phr = tokensFor(toks), K = o.stress == null ? .5 : Math.max(0, Math.min(1, o.stress));
    for (let pi = 0; pi < phr.length; pi++) {
      const ph = phr[pi], units = [], P = profile(ph.m, o.style), firstClause = pi === 0 || phr[pi - 1].end;
      const lastWi = ph.words.length - 1;
      for (let wi = 0; wi < ph.words.length;) {
        let used = 0;
        for (let L = Math.min(16, ph.words.length - wi); L >= 1; L--) {
          const ek = "~" + ph.words.slice(wi, wi + L).map(x => x.w).join(" ");
          if (bank[ek]) { units.push({ clip: bank[ek], wi }); used = L; break; }
        }
        if (used) { wi += used; continue; }
        const wd = ph.words[wi], ns = wd.syl.length;
        wd.syl.forEach((k, idx) => units.push({ k, wi, ep: !!(wd.syl.ep && wd.syl.ep.indexOf(idx) >= 0), last: idx === ns - 1, wl: ns, fromEnd: ns - 1 - idx, pen: !wd.cl && (idx === ns - 2 || ns === 1), em: !!wd.em, cl: !!wd.cl, finalWord: wi === lastWi, firstWord: wi === 0, prevCl: wi > 0 && !!ph.words[wi - 1].cl }));
        wi++;
      }
      const tot = units.length; let lastW = -1, sc = 0;
      for (const sy of units) {
        const isNewWord = sy.wi !== lastW; lastW = sy.wi;
        if (sy.clip) {
          if (isNewWord && n > 0 && sc > 0 && wGap > 40) addSil(wGap / SR * 1000);
          let w = stretch(sy.clip, sy.clip.length * .96 / (speed * P.speed), 160);
          { const cf = f0Fix(f0Of(sy.clip), med); let cr = cf > 0 && med > 0 ? Math.max(.88, Math.min(1.14, med / cf)) : 1; if (Math.abs(cr - 1) < .03) cr = 1; cr *= Math.pow(2, pst / 12); if (Math.abs(cr - 1) > .004) w = resample(w, cr); }
          join(w, (isNewWord && wGap > 40 && sc > 0) ? 0 : Math.round(xfBase * .6)); sc++; continue;
        }
        const kk = key(sy.k); let parts = [];
        const b = bank[kk];
        if (b) parts.push({ d: b, sy });
        else { const f = fallbackParts(sy.k); if (f && bank[key(f[0])] && bank[key(f[1])]) { parts.push({ d: bank[key(f[0])], sy: Object.assign({}, sy, { pen: false }) }); parts.push({ d: bank[key(f[1])], sy }); } else { missing[sy.k] = (missing[sy.k] || 0) + 1; continue; } }
        const attach = sy.prevCl || (isNewWord && false);
        if (isNewWord && n > 0 && sc > 0) {
          if (sy.em && feel > 0) addSil(60);
          else if (wGap > 40 && !attach) addSil(wGap / SR * 1000);
        }
        for (const p of parts) {
          const prog = tot > 1 ? sc / (tot - 1) : 0;
          // melody: gentle fall over the clause + feeling of the sentence (question, exclamation, mood ...)
          let st = tone * P.range * (1 - 2 * prog) + feel * P.base;
          if (firstClause && p.sy.firstWord) st += feel * P.start;
          if (ph.end && p.sy.finalWord) st += feel * P.end * (p.sy.fromEnd === 0 ? 1 : p.sy.fromEnd === 1 ? .6 : p.sy.fromEnd === 2 ? .3 : .12);
          else if (!ph.end && p.sy.finalWord && p.sy.fromEnd === 0) st += .4 * feel;
          if (p.sy.em) st += Math.max(feel, .4) * (p.sy.pen ? 1.5 : .8);
          const f = f0Of(p.d); let r = 1;
          const fx = f0Fix(f, med); if (fx > 0 && med > 0) { r = Math.max(.72, Math.min(1.4, med * Math.pow(2, st / 12) / fx)); r *= Math.pow(2, pst / 12); }
          else r = Math.pow(2, (pst + st * .5) / 12);
          let dur = .9 / (speed * P.speed) * (p.sy.pen ? 1 + .08 * K : 1 - .03 * K);
          if (p.sy.cl) dur *= .85;
          if (p.sy.em) dur *= 1.15;
          if (ph.end && p.sy.finalWord && p.sy.last) dur *= 1.1;
          dur = Math.max(.42, dur);
          let src = p.d; if (p.sy.ep) { src = src.subarray(0, Math.max(400, Math.floor(src.length * .55))); dur *= .55; }
          let w = resample(src, r); w = stretch(w, src.length * dur, f > 0 ? SR / (f * r) : 160);
          if (p.sy.ep) { const fo = Math.min(w.length >> 1, 700); for (let q = 0; q < fo; q++) w[w.length - 1 - q] *= q / fo; }
          const gain = (p.sy.ep ? .85 : 1) * (p.sy.pen ? 1 + .2 * K : 1) * (p.sy.cl ? .94 : 1) * (p.sy.em ? 1.12 : 1) * (ph.end && p.sy.finalWord && p.sy.last ? .93 : 1) * (1 + (P.gain - 1) * Math.max(.5, feel / .6));
          if (Math.abs(gain - 1) > .005) { const c = new Float32Array(w.length); for (let i = 0; i < w.length; i++) c[i] = w[i] * gain; w = c; }
          const wasGap = isNewWord && wGap > 40 && sc > 0 && !attach;
          join(w, wasGap ? 0 : (isNewWord ? Math.round(xfBase * (attach ? .9 : .6)) : Math.round(xfBase * (p.sy.ep ? 1.3 : 1))));
          sc++; if (++cnt % 25 === 0) await new Promise(res => setTimeout(res, 0));
        }
      }
      if (ph.gap) addSil(ph.gap * pause * (ph.end ? P.pause : 1));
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
    // 1. noise floor = quietest 20 ms of the whole recording
    let floor = 1e9; const W = Math.round(sr * .02), Hh = Math.round(sr * .01);
    for (let i = 0; i + W <= d.length; i += Hh) { let sum = 0; for (let j = 0; j < W; j += 2) sum += d[i + j] * d[i + j]; const r = Math.sqrt(sum / (W / 2)); if (r < floor) floor = r; }
    if (!isFinite(floor) || floor > 1) floor = 0;
    // 2. high-pass 85 Hz (removes rumble, hum, wind)
    const w0 = 2 * Math.PI * 85 / sr, cs = Math.cos(w0), al = Math.sin(w0) / 1.4142, a0 = 1 + al, b0 = (1 + cs) / 2 / a0, b1 = -(1 + cs) / a0, b2 = b0, a1 = -2 * cs / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    const from = Math.max(0, s - Math.round(sr * .05));
    for (let i = from; i < s; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; }
    for (let i = 0; i < n; i++) { const x = d[s + i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y * info.g; }
    // 3. soft noise gate: quiet parts close to the noise floor are turned down (not cut)
    if (floor > 0.0008) {
      const fr = Math.round(sr * .005), thr = floor * info.g * 2.6; let gprev = 1;
      for (let k = 0; k * fr < n; k++) {
        const a = Math.max(0, k * fr - fr), b = Math.min(n, k * fr + 2 * fr); let sum = 0; for (let j = a; j < b; j++) sum += o[j] * o[j];
        const env = Math.sqrt(sum / Math.max(1, b - a)), tg = env >= thr ? 1 : Math.max(.22, env / thr), gn = gprev + (tg - gprev) * (tg > gprev ? .6 : .15);
        for (let j = k * fr; j < Math.min(n, (k + 1) * fr); j++) o[j] *= gprev + (gn - gprev) * ((j - k * fr) / fr); gprev = gn;
      }
    }
    for (let i = 0; i < n; i++) { let a = o[i]; if (i < f) a *= i / f; if (n - 1 - i < f) a *= (n - 1 - i) / f; o[i] = a; }
    return o;
  }
  function b64ToBuf(b){ const bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a.buffer; }
  async function decodeEntry(ctx, en){ const buf = await ctx.decodeAudioData(b64ToBuf(en.d)); return cut(buf, en); }
  async function decodeBank(syl, ext){
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: SR }), bank = {};
    for (const k of Object.keys(syl || {})) { try { bank[k] = await decodeEntry(ctx, syl[k]); } catch (e) { /* skip */ } }
    for (const k of Object.keys(ext || {})) { try { bank["~" + k] = await decodeEntry(ctx, ext[k]); } catch (e) { /* skip */ } }
    try { ctx.close(); } catch (e) { /* ignore */ }
    return bank;
  }
  window.PCMVoice = { SR, sections, ALLITEMS, CORE, key, unkey, numWords, normalize, syllabify, tokens, describe, classify, renderAsync, TUNE_DEFAULT, extKey, clipId, neededKeys, styleFeatures, learnStyle, styleKey, wav, trimInfo, cut, decodeEntry, decodeBank, b64ToBuf };
})();
