// くじびき市民会議をつくろうの問題を作る（ブラウザと node の両方で使う）。
// 市民会議の人選び：くじで招かれた人のうち、出ると手を挙げた人が「池」になり、池から会議の人をくじで選ぶ。
// わく（グループごとの人数）を守ってくじを引くと、グループの中は同じくじでも、グループによって選ばれやすさがちがう。
// わくの人数がぴったり決まっているとき、グループ X の1人が選ばれる確率は「X のわく ÷ 池の X の人数」。わくなしなら、だれでも「会議の人数 ÷ 池の人数」。
// 出典は Flanigan, Gölz, Gupta, Hennig, Procaccia (2021) "Fair algorithms for selecting citizens' assemblies", Nature 596, 548–552
// （2026-11-30 に読んだ。引用は共有フォルダ games/kuji-kaigi-research.md）。池・グループの人数は作り話。政党・政治家・国の名前は出さない。
// 確率の数は全部ここで計算する（決め打ちしない）。乱数 R は呼ぶ回数が同じ tag なら毎回同じになるように使う（sort の比較の中では引かない）。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」と「このゲームについて」に出す）
  const SRC = {
    nature: ["Flanigan ほか「Fair algorithms for selecting citizens' assemblies」（Nature 596, 2021年）", "https://www.nature.com/articles/s41586-021-03788-6"],
    pmc: ["同じ論文の本文（PubMed Central）", "https://pmc.ncbi.nlm.nih.gov/articles/PMC8387237/"],
    panelot: ["Panelot（論文の選び方を使える道具）", "https://panelot.org/"],
  };

  // グループの組（A と B）。A は ●（青）、B は ▲（橙）。色だけで分けず、記号と名前でも分ける
  const PAIRS = [
    { id: "gaku", A: "大学を出た人", B: "大学を出ていない人" },
    { id: "nen", A: "若い人", B: "年配の人" },
    { id: "sumai", A: "町の中心に住む人", B: "町のはずれに住む人" },
  ];
  const PB = Object.fromEntries(PAIRS.map((p) => [p.id, p]));

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  const pick = (R, a) => a[ri(R, 0, a.length - 1)];

  // ---- 計算 ----
  const gcd = (x, y) => (y ? gcd(y, x % y) : x);
  // 確率の言い方：ちょうど整数の％なら「10%」、そうでなければ四捨五入して「約17%」
  const pctNum = (n, d) => (100 * n) / d;
  const pctStr = (n, d) => { const v = pctNum(n, d), r = Math.round(v); return Math.abs(v - r) < 1e-9 ? `${r}%` : `約${r}%`; };
  const fracStr = (n, d) => `${n}/${d}`;
  // 池と会議：a・b は池の A・B の人数、k は会議の人数、qa・qb は A・B のわく（qa＋qb＝k）
  const probA = (s) => s.qa / s.a, probB = (s) => s.qb / s.b, probN = (s) => s.k / (s.a + s.b);
  const ratio = (s) => Math.max(probA(s), probB(s)) / Math.min(probA(s), probB(s));
  const nameOf = (s, g) => PB[s.pair][g];
  const poolText = (s) => `池は${nameOf(s, "A")}${s.a}人・${nameOf(s, "B")}${s.b}人。`;
  const quotaText = (s) => `会議は${s.k}人で、わくは${nameOf(s, "A")}${s.qa}人・${nameOf(s, "B")}${s.qb}人。`;
  const calcA = (s) => `${nameOf(s, "A")}の1人：${fracStr(s.qa, s.a)}＝${pctStr(s.qa, s.a)}`;
  const calcB = (s) => `${nameOf(s, "B")}の1人：${fracStr(s.qb, s.b)}＝${pctStr(s.qb, s.b)}`;
  // 何倍の言い方（小数1けた）
  const baiStr = (r) => `${(Math.round(r * 10) / 10).toFixed(1).replace(/\.0$/, "")}倍`;

  // 池と会議をくじで作る。ok を満たすまで引き直す（引く回数は種で決まるので、同じ tag なら同じ池）
  const NS = [40, 50, 60, 80, 100, 120, 150, 200], KS = [6, 8, 10, 12, 20];
  function scen(R, ok, fix = {}) {
    for (let t = 0; t < 400; t++) {
      const pair = fix.pair || pick(R, PAIRS).id, N = fix.N || pick(R, NS), a = fix.a || 5 * ri(R, 2, N / 5 - 2), k = fix.k || pick(R, KS), qa = ri(R, 1, k - 1);
      const s = { pair, a, b: N - a, k, qa, qb: k - qa };
      if (s.qa > s.a || s.qb > s.b) continue;
      if (ok(s)) return s;
    }
    // まれに400回で見つからない種もある：当てはまる組を全部ならべて、その中から引く（null を返さない。QA のとことんで落ちた）
    const all = [];
    for (const pair of fix.pair ? [fix.pair] : PAIRS.map((p) => p.id)) for (const N of fix.N ? [fix.N] : NS) for (let a = 10; a <= N - 10; a += 5) for (const k of fix.k ? [fix.k] : KS) for (let qa = 1; qa < k; qa++) {
      const s = { pair, a, b: N - a, k, qa, qb: k - qa };
      if (s.qa <= s.a && s.qb <= s.b && ok(s)) all.push(s);
    }
    return all.length ? pick(R, all) : null;
  }

  // 2段目「どの計算？」の4つ（正解した人に、使った計算を選んでもらう）
  const GROUPS = {
    wq: { name: "わくの人数 ÷ そのグループの人数", sub: "わくを守るくじの、1人の選ばれやすさ", ng: "この問題は、わくを守るくじの1人の選ばれやすさです。そのグループの中でくじを引くので「わく÷そのグループの人数」です。" },
    kn: { name: "会議の人数 ÷ 池の人数", sub: "わくなしのくじの、1人の選ばれやすさ", ng: "この問題は、わくなしのくじです。池の全員から会議の人数を選ぶので「会議の人数÷池の人数」です。" },
    qk: { name: "わくの人数 ÷ 会議の人数", sub: "会議の中で、そのグループが占める割合", ng: "この問題は、会議の中の割合です。会議の人数でわるので「わく÷会議の人数」です。" },
    gn: { name: "そのグループの人数 ÷ 池の人数", sub: "池の中で、そのグループが占める割合", ng: "この問題は、池の中の割合です。池の人数でわるので「そのグループの人数÷池の人数」です。" },
  };

  // 問いの上の絵：池（上）と会議（下）の人数を帯で。A は ● と青、B は ▲ と橙（色だけにせず、字でも書く）
  function poolSvg(s, noQuota, hideQ) {
    const N = s.a + s.b, W = 296, x0 = 12, wa = Math.max(28, Math.min(W - 28, Math.round((W * s.a) / N)));
    const A = nameOf(s, "A"), B = nameOf(s, "B");
    const top = `<text x="${x0}" y="18" font-size="13" font-weight="700" fill="#1f1d3a">手を挙げた人の池 ${N}人</text>
      <rect x="${x0}" y="24" width="${wa}" height="26" fill="#3b6fd8"/><rect x="${x0 + wa}" y="24" width="${W - wa}" height="26" fill="#e07a22"/>
      <text x="${x0 + 6}" y="42" font-size="13" font-weight="700" fill="#fff">● ${s.a}</text><text x="${x0 + W - 6}" y="42" font-size="13" font-weight="700" fill="#20204a" text-anchor="end">▲ ${s.b}</text>`;
    const kw = Math.round((W * (noQuota ? 0.5 : s.qa / s.k)) || 0);
    const bot = noQuota || hideQ
      ? `<text x="${x0}" y="78" font-size="13" font-weight="700" fill="#1f1d3a">会議 ${s.k}人（${hideQ ? "わくは？" : "わくなし"}）</text><rect x="${x0}" y="84" width="${W}" height="22" fill="#fff" stroke="#1f1d3a" stroke-dasharray="5 4"/><text x="${x0 + W / 2}" y="100" font-size="12" text-anchor="middle" fill="#1f1d3a">${hideQ ? "わくを何人ずつにする？" : "だれが入るかは、くじしだい"}</text>`
      : `<text x="${x0}" y="78" font-size="13" font-weight="700" fill="#1f1d3a">会議 ${s.k}人（わく）</text><rect x="${x0}" y="84" width="${kw}" height="22" fill="#3b6fd8"/><rect x="${x0 + kw}" y="84" width="${W - kw}" height="22" fill="#e07a22"/>
        <text x="${x0 + 6}" y="100" font-size="12" font-weight="700" fill="#fff">● ${s.qa}</text><text x="${x0 + W - 6}" y="100" font-size="12" font-weight="700" fill="#20204a" text-anchor="end">▲ ${s.qb}</text>`;
    return `<svg viewBox="0 0 320 128" role="img" aria-label="池は${A}${s.a}人・${B}${s.b}人。会議は${s.k}人${noQuota ? "（わくなし）" : hideQ ? "（わくは問い）" : `、わくは${A}${s.qa}人・${B}${s.qb}人`}" data-a11y-keepcolor><rect width="320" height="128" fill="#fffdfb"/>${top}${bot}<text x="${x0}" y="122" font-size="11" fill="#4b4a66">● ${A}　▲ ${B}（作り話の人数）</text></svg>`;
  }

  const MEDIA = { kuji: "わくのあるくじ", nashi: "わくなしのくじ", kihon: "市民会議のきほん" };

  // ---- 種類ごとの作り方 ----
  // どっちが選ばれやすい？ lv0：差が2倍以上・lv1：1.3〜2倍（4回に1回は、ちょうど同じ）・lv2：1.08〜1.3倍の小さな差
  const SAME = "どちらも同じ";
  const DSIT = [(s) => "選ばれやすいのは、どっちの1人？", (s) => "会議に選ばれやすいのは、どっちのグループの人？", (s) => "くじを引くと、1人が選ばれる確率が高いのは？"];
  function dotchi(lv) {
    return (R) => {
      const eq = lv === 1 && R() < 0.25;
      const s = scen(R, (x) => { const r = ratio(x); return eq ? Math.abs(r - 1) < 1e-9 && x.qa !== x.qb : lv === 0 ? r >= 2 && r <= 6 : lv === 1 ? r >= 1.3 && r < 2 : r >= 1.08 && r < 1.3; });
      const si = ri(R, 0, DSIT.length - 1), opts = shuffle(R, [nameOf(s, "A"), nameOf(s, "B"), SAME]);
      const pa = probA(s), pb = probB(s), ans = Math.abs(pa - pb) < 1e-12 ? SAME : pa > pb ? nameOf(s, "A") : nameOf(s, "B");
      const why = `${calcA(s)}、${calcB(s)}。${ans === SAME ? "ちょうど同じです。わくが池の割合と同じだからです。" : `${ans}が約${baiStr(ratio(s))}選ばれやすい。`}`;
      return { s, media: MEDIA.kuji, q: `${poolText(s)}${quotaText(s)}\n${DSIT[si](s)}`, opts, ans, why, v: `${si}:${s.pair}:${s.a}:${s.b}:${s.k}:${s.qa}:${opts.indexOf(ans)}` };
    };
  }
  // まちがいの選び肢になる、ほかの計算（わく÷会議・グループ÷池・会議÷池・もう一方のグループ）
  function pctOpts(R, s, g, n, exact) {
    const q = g === "A" ? s.qa : s.qb, x = g === "A" ? s.a : s.b, oq = g === "A" ? s.qb : s.qa, ox = g === "A" ? s.b : s.a, N = s.a + s.b;
    const ans = pctStr(q, x), cand = [pctStr(q, s.k), pctStr(x, N), pctStr(s.k, N), pctStr(oq, ox), pctStr(q * 2, x), pctStr(q, x * 2)].filter((t) => t !== ans);
    const uniq = [...new Set(cand)];
    if (uniq.length < n - 1) return null;
    if (exact && /約/.test(ans)) return null;
    return { ans, opts: shuffle(R, [ans, ...pickN(R, uniq, n - 1)]) };
  }
  // グループ X の1人が選ばれる確率は？（lv0：ちょうどの％・3つから。lv1：約〇％・4つから）
  function pct(lv) {
    return (R) => {
      let s, g, o;
      for (let t = 0; t < 200 && !o; t++) {
        g = R() < 0.5 ? "A" : "B";
        s = scen(R, (x) => { const q = g === "A" ? x.qa : x.qb, y = g === "A" ? x.a : x.b; return lv === 0 ? (100 * q) % y === 0 : (100 * q) % y !== 0; });
        o = s && pctOpts(R, s, g, lv === 0 ? 3 : 4, lv === 0);
      }
      const nm = nameOf(s, g), calc = g === "A" ? calcA(s) : calcB(s);
      return { s, media: MEDIA.kuji, q: `${poolText(s)}${quotaText(s)}\n${nm}の1人が選ばれる確率は？`, opts: o.opts, ans: o.ans, why: `${calc}。わくの${g === "A" ? s.qa : s.qb}人を、池の${nm}${g === "A" ? s.a : s.b}人の中からくじで選ぶからです。`, v: `${g}:${s.pair}:${s.a}:${s.k}:${s.qa}:${o.opts.indexOf(o.ans)}` };
    };
  }
  // わくなしのくじ：1人が選ばれる確率は？（ちょうどの％）
  function nashi() {
    return (R) => {
      let s, o;
      for (let t = 0; t < 200 && !o; t++) {
        s = scen(R, (x) => (100 * x.k) % (x.a + x.b) === 0);
        const N = s.a + s.b, ans = pctStr(s.k, N), cand = [...new Set([pctStr(s.k * 2, N), pctStr(s.k, N * 2), pctStr(1, N), `${s.k}%`, pctStr(s.k, s.a), pctStr(s.k, s.b)].filter((x) => x !== ans))];
        if (cand.length >= 2) o = { ans, opts: shuffle(R, [ans, ...pickN(R, cand, 2)]) };
      }
      const N = s.a + s.b;
      return { s, noq: true, media: MEDIA.nashi, q: `わくなしのくじで、池${N}人から会議${s.k}人を選ぶ。\n1人が選ばれる確率は？`, opts: o.opts, ans: o.ans, why: `${s.k}÷${N}＝${pctStr(s.k, N)}。わくが無ければ、池のだれでも同じ確率です。`, v: `${N}:${s.k}:${o.opts.indexOf(o.ans)}` };
    };
  }
  // わくなしのくじ：どっちが選ばれやすい？（答えは「どちらも同じ」。人数の少ないグループが選ばれにくい、と思いがち）
  function onaji() {
    return (R) => {
      const s = scen(R, (x) => Math.abs(x.a - x.b) >= 20), si = ri(R, 0, DSIT.length - 1), opts = shuffle(R, [nameOf(s, "A"), nameOf(s, "B"), SAME]), N = s.a + s.b;
      return { s, noq: true, media: MEDIA.nashi, q: `${poolText(s)}わくなしのくじで、会議${s.k}人を選ぶ。\n${DSIT[si](s)}`, opts, ans: SAME, why: `わくなしなら、だれでも ${fracStr(s.k, N)}＝${pctStr(s.k, N)}。人数の多いグループは、会議に入る人数が多くなりやすいだけです。`, v: `${si}:${s.pair}:${s.a}:${s.k}:${opts.indexOf(SAME)}` };
    };
  }
  // 会議の中の割合は？（わく÷会議。1人の選ばれやすさとはちがう）
  function kaigi() {
    return (R) => {
      let s, g, o;
      for (let t = 0; t < 200 && !o; t++) {
        g = R() < 0.5 ? "A" : "B";
        s = scen(R, (x) => { const q = g === "A" ? x.qa : x.qb, y = g === "A" ? x.a : x.b; return (100 * q) % x.k === 0 && (100 * q) % y === 0 && q * (x.a + x.b) !== y * x.k; });
        if (!s) continue;
        const q = g === "A" ? s.qa : s.qb, y = g === "A" ? s.a : s.b, ans = pctStr(q, s.k), cand = [...new Set([pctStr(q, y), pctStr(y, s.a + s.b), pctStr(s.k, s.a + s.b)].filter((x) => x !== ans))];
        if (cand.length >= 2) o = { ans, opts: shuffle(R, [ans, ...pickN(R, cand, 2)]) };
      }
      const nm = nameOf(s, g), q = g === "A" ? s.qa : s.qb;
      return { s, media: MEDIA.kuji, q: `${poolText(s)}${quotaText(s)}\n会議${s.k}人のうち、${nm}は何％？`, opts: o.opts, ans: o.ans, why: `${q}÷${s.k}＝${pctStr(q, s.k)}。これは会議の中の割合で、1人の選ばれやすさ（${fracStr(q, g === "A" ? s.a : s.b)}）とは別の数です。`, v: `${g}:${s.pair}:${s.a}:${s.k}:${s.qa}:${o.opts.indexOf(o.ans)}` };
    };
  }
  // 何倍の差？（ちょうど0.5きざみに近い差だけを出す）
  const STEPS = [1.5, 2, 2.5, 3, 4, 5, 6];
  function bai() {
    return (R) => {
      const s = scen(R, (x) => { const r = ratio(x); return STEPS.some((st) => Math.abs(r / st - 1) < 0.03); });
      const r = ratio(s), st = STEPS.find((x) => Math.abs(r / x - 1) < 0.03), ans = `約${baiStr(st)}`, ds = pickN(R, STEPS.filter((x) => x !== st), 3).map((x) => `約${baiStr(x)}`);
      const hi = probA(s) > probB(s) ? "A" : "B", lo = hi === "A" ? "B" : "A";
      return { s, media: MEDIA.kuji, q: `${poolText(s)}${quotaText(s)}\n${nameOf(s, hi)}の1人は、${nameOf(s, lo)}の1人の何倍選ばれやすい？`, opts: shuffle(R, [ans, ...ds]), ans, why: `${calcA(s)}、${calcB(s)}。わり算すると約${baiStr(r)}です。`, v: `${s.pair}:${s.a}:${s.k}:${s.qa}:${ds.join(".")}` };
    };
  }
  // 選ばれやすさがそろうわくは？（池の割合と同じわく：qa÷a＝qb÷b）
  const splitStr = (s, qa) => `${nameOf(s, "A")}${qa}人・${nameOf(s, "B")}${s.k - qa}人`;
  function soroe() {
    return (R) => {
      const s = scen(R, (x) => (x.k * x.a) % (x.a + x.b) === 0 && (x.k * x.a) / (x.a + x.b) !== x.k / 2 && (x.k * x.a) / (x.a + x.b) >= 1 && (x.k * x.a) / (x.a + x.b) <= x.k - 1);
      const qa = (s.k * s.a) / (s.a + s.b), cand = [s.k / 2, qa + 1, qa - 1, qa + 2, qa - 2, s.k - qa].filter((x) => Number.isInteger(x) && x >= 0 && x <= s.k && x !== qa && x <= s.a && s.k - x <= s.b);
      const ds = pickN(R, [...new Set(cand)], 3), ans = splitStr(s, qa);
      return { s: { ...s, qa, qb: s.k - qa }, hideq: true, media: MEDIA.kuji, q: `${poolText(s)}会議は${s.k}人。\nどちらの1人も選ばれやすさが同じになるわくは？`, opts: shuffle(R, [ans, ...ds.map((x) => splitStr(s, x))]), ans, why: `${fracStr(qa, s.a)}＝${fracStr(s.k - qa, s.b)}＝${pctStr(s.k, s.a + s.b)}。池の割合と同じわくなら、わくなしのくじと同じ確率になります。`, v: `${s.pair}:${s.a}:${s.k}:${ds.join(".")}` };
    };
  }
  // 1000回引くと、グループ X のある1人は何回くらい選ばれる？（1000×わく÷人数が整数のときだけ）
  function sen() {
    return (R) => {
      let s, g, o;
      for (let t = 0; t < 200 && !o; t++) {
        g = R() < 0.5 ? "A" : "B";
        s = scen(R, (x) => { const q = g === "A" ? x.qa : x.qb, y = g === "A" ? x.a : x.b; return (1000 * q) % y === 0 && (1000 * x.k) % (x.a + x.b) === 0 && q * (x.a + x.b) !== y * x.k; });
        if (!s) continue;
        const q = g === "A" ? s.qa : s.qb, y = g === "A" ? s.a : s.b, ans = `約${(1000 * q) / y}回`;
        const cand = [...new Set([`約${(1000 * s.k) / (s.a + s.b)}回`, `約${Math.round((1000 * q) / s.k)}回`, `約${q}回`, `約${(2000 * q) / y}回`, `約${Math.round((500 * q) / y)}回`].filter((x) => x !== ans))];
        if (cand.length >= 3) o = { ans, opts: shuffle(R, [ans, ...pickN(R, cand, 3)]) };
      }
      const nm = nameOf(s, g), q = g === "A" ? s.qa : s.qb, y = g === "A" ? s.a : s.b;
      return { s, media: MEDIA.kuji, q: `${poolText(s)}${quotaText(s)}\nくじを1000回引くと、${nm}のある1人は何回くらい選ばれる？`, opts: o.opts, ans: o.ans, why: `1回で ${fracStr(q, y)}。1000回なら 1000×${q}÷${y}＝${(1000 * q) / y}回くらい（くじなので、少しずれます）。`, v: `${g}:${s.pair}:${s.a}:${s.k}:${s.qa}:${o.opts.indexOf(o.ans)}` };
    };
  }
  // 2つの案：差（大きいほう÷小さいほう）が小さいのは？
  function hikaku() {
    return (R) => {
      let s, q2;
      for (let t = 0; t < 200 && q2 == null; t++) {
        s = scen(R, (x) => ratio(x) >= 1.2);
        const alt = [];
        for (let qa = 1; qa < s.k; qa++) { if (qa === s.qa || qa > s.a || s.k - qa > s.b) continue; const r2 = ratio({ ...s, qa, qb: s.k - qa }), r1 = ratio(s); if (Math.max(r1, r2) / Math.min(r1, r2) >= 1.25) alt.push(qa); }
        if (alt.length) q2 = pick(R, alt);
      }
      const s2 = { ...s, qa: q2, qb: s.k - q2 }, ord = R() < 0.5 ? [s, s2] : [s2, s], lab = ["案ア", "案イ"];
      const best = ratio(ord[0]) < ratio(ord[1]) ? 0 : 1, opts = lab.map((l, i) => `${l}（${splitStr(s, ord[i].qa)}）`);
      const rs = ord.map((x) => `${x.qa}/${x.a}と${x.qb}/${x.b}で約${baiStr(ratio(x))}`);
      return { s: ord[best], media: MEDIA.kuji, q: `${poolText(s)}会議は${s.k}人。\nグループの選ばれやすさの差が小さいのは、どっちのわく？`, opts: [...opts, SAME], ans: opts[best], why: `案ア：${rs[0]}、案イ：${rs[1]}の差。差が小さいのは${lab[best]}（約${baiStr(ratio(ord[best]))}）です。`, v: `${s.pair}:${s.a}:${s.k}:${ord[0].qa}:${ord[1].qa}` };
    };
  }
  // 確率を〇％にするには、わくを何人に？
  function gyaku() {
    return (R) => {
      let s, g, p, o;
      for (let t = 0; t < 300 && !o; t++) {
        g = R() < 0.5 ? "A" : "B";
        s = scen(R, (x) => { const q = g === "A" ? x.qa : x.qb, y = g === "A" ? x.a : x.b; return (100 * q) % y === 0; });
        if (!s) continue;
        const q = g === "A" ? s.qa : s.qb, y = g === "A" ? s.a : s.b; p = (100 * q) / y;
        const cand = [...new Set([(p * s.k) / 100, (p * (s.a + s.b)) / 100, q + 1, q - 1, q * 2].filter((x) => Number.isInteger(x) && x > 0 && x !== q && x <= y))];
        if (cand.length >= 3) o = { ans: `${q}人`, opts: shuffle(R, [`${q}人`, ...pickN(R, cand, 3).map((x) => `${x}人`)]) };
      }
      const nm = nameOf(s, g), y = g === "A" ? s.a : s.b, q = g === "A" ? s.qa : s.qb;
      return { s, media: MEDIA.kuji, q: `${poolText(s)}会議は${s.k}人。\n${nm}の1人が選ばれる確率を${p}%にするには、${nm}のわくを何人に？`, opts: o.opts, ans: o.ans, why: `わく÷${y}人＝${p}%。わく＝${y}×${p}÷100＝${q}人です。`, v: `${g}:${s.pair}:${s.a}:${s.k}:${q}:${o.opts.indexOf(o.ans)}` };
    };
  }
  // 手を挙げた人が増えたら？（わくは同じ。増えたグループの1人は選ばれにくくなり、もう一方は変わらない）
  const FUE = ["下がる", "上がる", "変わらない"];
  function fue() {
    return (R) => {
      const s = scen(R, (x) => x.a + 20 <= 260 && x.qa >= 2), add = pick(R, [10, 20, 30, 40]), ask = R() < 0.6 ? "A" : "B", s2 = { ...s, a: s.a + add };
      const before = ask === "A" ? pctStr(s.qa, s.a) : pctStr(s.qb, s.b), after = ask === "A" ? pctStr(s2.qa, s2.a) : pctStr(s2.qb, s2.b), ans = ask === "A" ? "下がる" : "変わらない";
      const opts = shuffle(R, FUE);
      return { s: s2, media: MEDIA.kuji, q: `${poolText(s)}${quotaText(s)}\n${nameOf(s, "A")}で手を挙げた人が、あと${add}人増えた（わくは同じ）。${nameOf(s, ask)}の1人の選ばれやすさは？`, opts, ans, why: `${ask === "A" ? `${fracStr(s.qa, s.a)}→${fracStr(s2.qa, s2.a)}` : `${fracStr(s.qb, s.b)}のまま`}。${before}→${after}。わくは同じなので、人の増えたグループだけ選ばれにくくなります。`, v: `${ask}:${s.pair}:${s.a}:${s.k}:${s.qa}:${add}:${opts.indexOf(ans)}` };
    };
  }

  // 決まりの問題（論文に書いてあること）。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方
  function fact(sit, ans, ws) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = pickN(R, ws, lv === 0 ? 2 : 3);
      return { media: MEDIA.kihon, q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, v: `${si}:${ds.map((d) => ws.indexOf(d)).join(".")}` };
    };
  }
  // 種類：id・難しさ・2段目（使う計算。決まりの問題は null）・名前・ヒント2つ・出典・作り方。why は作るときに数から書く（決まりの問題は w）
  const K = (id, lv, grp, name, look, key, make) => ({ id, lv, grp, name, look, key, src: ["nature", "pmc"], make });
  const F = (id, lv, src, name, look, key, w, sit, ans, ws) => ({ id, lv, grp: null, name, look, key, w, src, ans, make: fact(sit, ans, ws) });
  const KINDS = [
    // ---- やさしい ----
    K("dotchi0", 0, "wq", "わくがあると、選ばれやすさに差", "1人ずつの確率をくらべます。", "わくの人数 ÷ そのグループの人数 をくらべます。", dotchi(0)),
    K("pct0", 0, "wq", "1人の選ばれやすさ ＝ わく ÷ 人数", "そのグループの中で、くじを引きます。", "わくの人数を、池のそのグループの人数でわります。", pct(0)),
    K("nashi0", 0, "kn", "わくなしなら、だれでも同じ確率", "池のだれでも、同じくじです。", "会議の人数 ÷ 池の人数 です。", nashi()),
    K("onaji0", 0, "kn", "わくなしなら、人数の少ないグループも同じ", "グループの人数で変わる？", "わくが無ければ、1人の確率はだれでも 会議÷池 です。", onaji()),
    K("kaigi0", 0, "qk", "会議の中の割合は、わく ÷ 会議", "会議の人数でわります。", "1人の選ばれやすさとは、わる数がちがいます。", kaigi()),
    F("ike", 0, ["pmc"], "「池」は、招かれて手を挙げた人", "くじで手紙が届きます。", "招かれた人のうち、出たいと答えた人が「池」です。",
      "くじで招かれた人のうち、出たいと手を挙げた人が「池」です。会議の人は、この池からくじで選びます。",
      ["市民会議の人選びで「池」とは？", "会議の人を選ぶもとになる「池」は、どんな人たち？", "くじびき市民会議の「池」に入るのは？"], "くじで招かれて、手を挙げた人", ["町に住む人を全員集めた人", "もう会議に選ばれた人たち", "わくの人数を決める係の人", "くじの紙を作って配る人"]),
    F("waku", 0, ["pmc"], "わくは、会議を全体の姿に近づけるため", "性別・年れい・学歴などで決めます。", "わくは、全体の人の割合におおよそ合わせて決めます。",
      "わくは、性別・年れい・学歴などで決め、全体の人の割合におおよそ合わせます。会議の顔ぶれを全体に近づけるためです。",
      ["会議の人選びで「わく」を決めるのは、何のため？", "グループごとのわく（人数）を決めるわけは？", "わくを使うと、会議はどうなる？"], "会議の顔ぶれを全体に近づけるため", ["話し合いを早く終わらせるため", "くじを使わずに人を決めるため", "選ばれる人を前もって決めるため", "手を挙げた人の池を小さくするため"]),
    // ---- ふつう ----
    K("dotchi1", 1, "wq", "差が小さいときも、計算でくらべる", "どちらも、わく ÷ 人数 を出します。", "わくが池の割合と同じなら、ちょうど同じになります。", dotchi(1)),
    K("pct1", 1, "wq", "選ばれやすさを％で（約〇％）", "わくの人数を、グループの人数でわります。", "ほかの計算（会議でわる・池でわる）とまちがえないで。", pct(1)),
    K("bai1", 1, "wq", "何倍の差？ 2つの確率をわり算", "2つのグループの確率を出します。", "大きいほうの確率 ÷ 小さいほうの確率 です。", bai()),
    K("soroe1", 1, "wq", "池の割合と同じわくなら、そろう", "池の中の割合を見ます。", "会議の人数 × そのグループの人数 ÷ 池の人数 です。", soroe()),
    K("sen1", 1, "wq", "1000回引くと、何回くらい選ばれる？", "1回の確率に1000をかけます。", "1回の確率は、わく ÷ そのグループの人数 です。", sen()),
    F("katayori", 1, ["pmc"], "池は、手を挙げやすい人にかたよる", "招かれて「出ます」と答える人は？", "招待を受けやすいグループの人が、池に多くなりがちです。",
      "招待を受けやすいグループの人が、池に多く入りがちです。だから池は全体の姿とずれ、わくが要ります。",
      ["手を挙げた人の池が、全体の人の割合とずれるのは、なぜ？", "池の顔ぶれがかたよりやすいわけは？", "池に多くなりやすいのは、どんなグループの人？"], "手を挙げやすいグループがあるから", ["くじがずるいから", "会議の人数が少ないから", "わくを先に決めるから", "池の人数が多すぎるから"]),
    F("flan", 1, ["pmc", "nature"], "わくを守ったまま、確率をなるべくそろえる", "選ばれにくい人に目を向けます。", "いちばん選ばれにくい人の確率を、なるべく上げます。",
      "Flanigan ほか（2021年）は、わくを守ったまま確率をなるべくそろえる計算を作りました。いちばん低い確率を上げます。",
      ["Flanigan ほか（2021年）の計算は、わくを守ったまま、何をなるべく上げる？", "わくを守ったまま確率をそろえる計算は、まず何を上げる？", "論文の「公平な」選び方が、いちばん先に大きくするのは？"], "いちばん選ばれにくい人の確率", ["会議に出る人の人数そのもの", "手を挙げた人の池の人数", "いちばん選ばれやすい人の確率", "くじを引く回数と時間"]),
    // ---- むずかしい ----
    K("dotchi2", 2, "wq", "差がわずかでも、計算で見分ける", "わく ÷ 人数 を、小数まで出します。", "差は1.3倍より小さいです。よく計算して。", dotchi(2)),
    K("hikaku2", 2, "wq", "2つの案で、差の大きさをくらべる", "2つの案で、それぞれ何倍の差かを出します。", "それぞれ 大きい確率÷小さい確率 を出してくらべます。", hikaku()),
    K("gyaku2", 2, "wq", "確率から、わくの人数を逆に出す", "わく ÷ 人数 ＝ 〇％ になる数は？", "わく ＝ そのグループの人数 × 〇 ÷ 100 です。", gyaku()),
    K("fue2", 2, "wq", "手を挙げた人が増えると、選ばれにくく", "わくは同じです。わる数が変わるのは？", "人が増えたグループだけ、わる数が大きくなります。", fue()),
    F("zero", 2, ["pmc"], "前の選び方では、ほぼ選ばれない人も", "1人ずつ選ぶ、前からのやり方です。", "わくを守るだけの選び方では、ほとんど選ばれない人が出ました。",
      "1人ずつ選ぶ前からのやり方では、もっとそろえられるのに、ほとんど選ばれない人がいました（Flanigan ほか）。",
      ["前からの選び方（1人ずつ選ぶ）で、論文が見つけたことは？", "わくを守るだけの前からの選び方では、どんな人がいた？", "前からの選び方の問題として、論文があげたのは？"], "ほとんど選ばれない人がいた", ["全員が同じ確率だった", "くじを使っていなかった", "池の全員が選ばれた", "会議の人数が毎回ちがった"]),
    F("yonju", 2, ["nature", "panelot"], "論文の計算は、40以上の会議で使われた", "世界のあちこちで使われています。", "論文の時点で、40をこえる市民会議の人選びに使われました。",
      "論文（2021年）の時点で、この計算は世界の40以上の市民会議の人選びに使われました。Panelot でだれでも使えます。",
      ["Flanigan ほかの計算は、論文の時点でいくつ以上の市民会議に使われた？", "論文の選び方が使われた市民会議の数は？（2021年の時点）", "論文の時点で、この計算で人を選んだ市民会議は？"], "40以上", ["1つだけ", "5つ", "まだ使われていない", "1000以上"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "dotchi0|2026-12-01:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    const svg = p.s ? poolSvg(p.s, p.noq, p.hideq) : ""; // そろうわくの問題（hideq）は、答えのわくを絵に出さない
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: p.why || k.w, grp: k.grp, gwhy: k.grp ? `この問題は「${GROUPS[k.grp].name}」で出します。` : "", svg, type: "act", ...p, src: (p.src || k.src).map((x) => SRC[x]) };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // むずかしい種類を2組に分け、日ごとに入れ替える（2027-01-02 から。2026-12-22 の「前の日の上級と同じ種類が52%」を無くす）。
  // 上級（side=0）はその日の組、今日のむずかしい1問（side=1）はもう一方の組から選ぶ → 上級は前の日の上級と種類が重ならず、今日のむずかしいとも重ならない。
  // それより前の日は決め方を変えない（過去の日の問題が変わらないように）。
  const HARD_FROM = "2027-01-02";
  function hardPool(date, side) {
    const all = kindsOf(2);
    if (date < HARD_FROM) return all;
    const half = all.length / 2, n = Math.floor(Date.parse(date) / 864e5);
    const g = (n + side) % 2;
    return all.slice(g * half, (g + 1) * half);
  }
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, hardPool(date, 1), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) {
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, hardPool(date, 0).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  // くじを1回引く（実験室で使う）。R は 0〜1 の乱数を返す関数。わくありなら A から qa 人・B から qb 人、わくなしなら池から k 人を選ぶ。
  // 返すのは選ばれた人の番号（0〜a-1 が A、a〜a+b-1 が B）
  function draw(R, s, noQuota) {
    const take = (from, n) => { const b = from.slice(); for (let i = 0; i < n; i++) { const j = i + Math.floor(R() * (b.length - i)); [b[i], b[j]] = [b[j], b[i]]; } return b.slice(0, n); };
    const idsA = Array.from({ length: s.a }, (_, i) => i), idsB = Array.from({ length: s.b }, (_, i) => s.a + i);
    return noQuota ? take([...idsA, ...idsB], s.k) : [...take(idsA, s.qa), ...take(idsB, s.qb)];
  }
  // 何回も引いて、グループごとの「1人あたり選ばれた割合」を数える（のべの選ばれた数 ÷（回数 × グループの人数））
  function simulate(R, s, noQuota, n) {
    let ca = 0, cb = 0;
    for (let t = 0; t < n; t++) for (const id of draw(R, s, noQuota)) { if (id < s.a) ca++; else cb++; }
    return { a: s.a ? ca / (n * s.a) : 0, b: s.b ? cb / (n * s.b) : 0, n };
  }

  const KJK = { KINDS, BY, GROUPS, LV, SRC, PAIRS, PB, MEDIA, SAME, STEPS, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN, poolSvg, probA, probB, probN, ratio, pctStr, pctNum, fracStr, baiStr, draw, simulate, gcd };
  if (typeof module !== "undefined" && module.exports) module.exports = KJK; else root.KJK = KJK;
})(typeof self !== "undefined" ? self : this);
