// 噴火警戒レベルよみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、下の SRC の気象庁の資料で確かめたことだけ（2026-11-13 に読んだ。表は画像なので、本文・リーフレットの文で確かめたキーワード・警報の名前・注意書きを使う）。
// 山の名前はすべて架空（実在の火山の今のレベルは出さない）。
// 問題はどれも「場面を読んで、することや答えを4つから選ぶ」形（type: "act"）。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・MTS は最後に足すだけにする（並べ替え・削除をすると過去の日の問題が変わる）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    lv: ["気象庁「噴火警戒レベルの説明」", "https://www.jma.go.jp/jma/kishou/know/kazan/level_toha/level_toha.html"],
    leaf: ["気象庁 リーフレット「噴火警報と噴火警戒レベル」", "https://www.jma.go.jp/jma/kishou/books/funka/funka.pdf"],
    info: ["気象庁「噴火警報・予報の説明」", "https://www.jma.go.jp/jma/kishou/know/kazan/volinfo.html"],
    yama: ["気象庁「火山別の噴火警戒レベルのリーフレット」", "https://www.data.jma.go.jp/vois/data/tokyo/keikailevel.html"],
  };

  // 架空の山
  const MTS = ["あかつき山", "しらなみ岳", "くろかげ山", "ゆうなぎ岳", "みそら山", "ほしづき岳"];
  // レベルとキーワード（気象庁の資料のとおり）
  const KW = { 5: "避難", 4: "高齢者等避難", 3: "入山規制", 2: "火口周辺規制", 1: "活火山であることに留意" };
  const KEIHO = { 5: "噴火警報（居住地域）", 4: "噴火警報（居住地域）", 3: "噴火警報（火口周辺）", 2: "噴火警報（火口周辺）", 1: "噴火予報" };
  // 火山活動の状況（気象庁の資料の文。レベル4・5だけ）
  const JOKYO = { 5: "居住地域に重大な被害を及ぼす噴火が発生、あるいは切迫している", 4: "居住地域に重大な被害を及ぼす噴火が発生すると予想される" };
  const grpOfLv = (l) => (l >= 4 ? "kyoju" : l >= 2 ? "kakou" : "igai");
  const lvLabel = (l) => `レベル${l}（${KW[l]}）`;

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
  // part:freshTag:begin（shared-workflows の template/parts/data/freshTag.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function freshTag(tag, from) { const m = /\|(\d{4}-\d\d-\d\d):/.exec(String(tag || "")); return !m || m[1] >= from; }
  // part:freshTag:end
  // 2026-12-28 の日と練習から、まちがいの選び肢にも「とは限らない」を入れる（正解の選び肢の100%に入っていて、言葉だけで当たった）。過去の日の問題は変えない
  const CUE_FROM = "2026-12-28";
  const pickN = (R, arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  const shuffle = (R, arr) => pickN(R, arr, arr.length);

  // 場面の問題：場面 sit から1つ、正しい答え good から1つ、まちがい bad から3つ
  function act(sit, good, bad, badFresh) {
    return (R, fresh) => {
      const m = pick(R, MTS), si = ri(R, 0, sit.length - 1), gi = ri(R, 0, good.length - 1), pool = fresh && badFresh ? [...bad, ...badFresh] : bad;
      return { type: "act", media: "こんなとき", prod: m, q: sit[si](m), opts: shuffle(R, [good[gi](m), ...pickN(R, pool, 3).map((f) => f(m))]), ans: good[gi](m), v: `${MTS.indexOf(m)}:${si}:${gi}` };
    };
  }
  // レベルで答えが変わる問題：levels から1つ選び、q(レベル, 山) を出し、答えは ans(レベル)、まちがいは others(レベル) から3つ。2段目の分け方はレベルで決まる
  // q は言い方の並び（どれか1つ）
  function byLevel(levels, qs, ans, others) {
    return (R) => {
      const m = pick(R, MTS), l = pick(R, levels), qi = ri(R, 0, qs.length - 1), a = ans(l);
      return { type: "act", media: "こんなとき", prod: m, q: qs[qi](l, m), opts: shuffle(R, [a, ...pickN(R, others(l).filter((x) => x !== a), 3)]), ans: a, v: `${MTS.indexOf(m)}:${l}:${qi}`, grp: grpOfLv(l) };
    };
  }

  // 種類：id・難しさ・帳に出す名前・見るところ（ヒント1）・なぜ（正解のあと）・出典・作り方
  const KINDS = [
    // ---- やさしい ----
    { id: "kw", lv: 0, name: "レベルとキーワード", src: ["lv", "leaf"],
      look: "数字が大きいほど、危ない所が人の住む所に近づきます。",
      why: "キーワードは、5「避難」・4「高齢者等避難」・3「入山規制」・2「火口周辺規制」・1「活火山であることに留意」です。",
      make: byLevel([1, 2, 3, 4, 5], [(l, m) => `${m}に「噴火警戒レベル${l}」が出た。このレベルのキーワードは？`, (l, m) => `${m}は噴火警戒レベル${l}。キーワードは？`], (l) => KW[l], () => Object.values(KW)) },
    { id: "l5", lv: 0, name: "レベル5（避難）", src: ["lv", "leaf"],
      look: "キーワードの「避難」は、だれに向けたものでしょう。",
      why: "レベル5は、住む所に大きな被害をおよぼす噴火が起きた、または差しせまっているときです。危険な地域に住む人は避難します。",
      make: act([(m) => `${m}のふもとの町に住んでいる。${m}に噴火警戒レベル5（避難）が出た。どうする？`, (m) => `${m}の近くの家にいるとき、噴火警戒レベル5（避難）が出た。どうする？`],
        [() => "危険な地域から避難する", () => "家にとどまらず、危険な地域の外へ避難する"],
        [() => "家で様子を見て、灰がふってきたら考える", (m) => `噴火を見に${m}へ近づく`, () => "登山する人だけの話なので、ふだんどおり過ごす", () => "レベル5が下がるまで、窓を閉めて家で待つ"]) },
    { id: "l3", lv: 0, name: "レベル3（入山規制）", src: ["lv", "leaf"],
      look: "キーワードの「入山規制」は、山に入ることについての言葉です。",
      why: "レベル3のキーワードは「入山規制」です。登山や山に入ることが規制されるので、登る予定はやめます。",
      make: act([(m) => `今日は${m}に登る予定。調べると噴火警戒レベル3（入山規制）が出ていた。どうする？`, (m) => `家族で${m}のハイキングを計画中。噴火警戒レベル3（入山規制）が出ている。どうする？`],
        [() => "山に入らず、登る予定をやめる", () => "登山をやめて、別の日に計画しなおす"],
        [() => "急いで登って、早めに下りればよい", () => "火口のようすを近くで見に行く", () => "規制の看板の先も、気をつければ入ってよい", () => "レベル3は住む人の話なので、登山には関係ない"]) },
    { id: "l2", lv: 0, name: "レベル2（火口周辺規制）", src: ["lv", "leaf"],
      look: "キーワードの「火口周辺規制」は、どこに入れないという言葉でしょう。",
      why: "レベル2のキーワードは「火口周辺規制」です。火口のまわりへの立ち入りが規制されます。規制された所には入りません。",
      make: act([(m) => `${m}を登山中、噴火警戒レベル2（火口周辺規制）が出た。どうする？`, (m) => `${m}にレベル2（火口周辺規制）。山頂の火口まで行く予定だった。どうする？`],
        [() => "火口のまわりの規制された所には入らない", () => "火口のまわりには近づかず、規制を守る"],
        [() => "火口をのぞいて、写真をとってから下りる", () => "家族みんなで、ふもとの家から避難する", () => "レベル2は「何もしなくてよい」という合図", () => "ロープの先が近道なら、くぐって進む"]) },
    // ---- ふつう ----
    { id: "l4", lv: 1, name: "レベル4（高齢者等避難）", src: ["lv", "leaf"],
      look: "キーワードに出てくる「高齢者等」がヒントです。",
      why: "レベル4は「高齢者等避難」。住む所に重大な被害の噴火が予想されるとき、お年寄りなどが避難し、ほかの人は避難の準備をします。",
      make: act([(m) => `${m}のふもとに祖母と住む。噴火警戒レベル4（高齢者等避難）が出た。どうする？`, (m) => `${m}のふもとの町。噴火警戒レベル4（高齢者等避難）が出た。この町の人はどうする？`],
        [() => "お年寄りなどは避難し、ほかの人も避難の準備をする", () => "避難に時間のかかる人から避難を始め、家族も準備する"],
        [() => "レベル5になるまで、だれも何もしない", () => "お年寄りは家に残り、若い人だけ避難する", () => "噴火のようすを見に山へ向かう", () => "4は火口のまわりだけの話なので、町は関係ない"]) },
    { id: "l1", lv: 1, name: "レベル1でも油断しない", src: ["lv", "leaf"],
      look: "レベル1のキーワードは「活火山であることに留意」です。",
      why: "レベル1は「活火山であることに留意」です。火山によっては、前ぶれが観測されないまま噴火することもあります。活火山だと知って、火山の情報を確かめてから登ります。",
      make: act([(m) => `${m}は噴火警戒レベル1。これから登山する。どう考える？`, (m) => `${m}は噴火警戒レベル1（活火山であることに留意）。登山の前にすることは？`],
        [() => "活火山だと知って、火山の情報を確かめてから登る", () => "噴火することもある山だと知り、情報を見てから登る"],
        [() => "レベル1は噴火しないという意味なので、何も確かめない", () => "家から避難する", () => "レベル1の山には、だれも入ってはいけない", () => "火口の中まで、どこでも自由に入ってよい"]) },
    { id: "jokyo", lv: 1, name: "火山のようすとレベル", src: ["lv", "leaf"],
      look: "「発生、あるいは切迫」と「発生すると予想される」のちがいを見ましょう。",
      why: "レベル5は、住む所に重大な被害の噴火が「発生、あるいは切迫」しているとき。レベル4は、それが「発生すると予想される」ときです。",
      make: byLevel([4, 5], [(l, m) => `${m}：「${JOKYO[l]}」。レベルは？`, (l) => `「${JOKYO[l]}」。これはレベルいくつ？`, (l, m) => `${m}「${JOKYO[l]}」。レベルは？`], (l) => lvLabel(l), () => [5, 4, 3, 2].map(lvLabel)) },
    { id: "keiho", lv: 1, name: "警報・予報の名前", src: ["leaf", "info"],
      look: "「居住地域」と「火口周辺」、どちらの言葉が合うでしょう。",
      why: "レベル4・5は「噴火警報（居住地域）」、レベル2・3は「噴火警報（火口周辺）」、レベル1は「噴火予報」として出されます。",
      make: byLevel([1, 2, 3, 4, 5], [(l, m) => `${m}に噴火警戒レベル${l}（${KW[l]}）。このとき気象庁が出しているのは？`, (l, m) => `${m}はレベル${l}（${KW[l]}）。出ている情報の名前は？`], (l) => KEIHO[l], () => ["噴火警報（居住地域）", "噴火警報（火口周辺）", "噴火予報", "大雨警報"]) },
    // ---- むずかしい ----
    { id: "jun", lv: 2, name: "順番どおりとは限らない", src: ["lv"],
      look: "レベルは、いつも1つずつ上がるでしょうか。",
      why: "火山の状況によっては、異常が観測されずに噴火することもあり、レベルは段階を追って順番どおりに上がるとは限りません（下がるときも同じです）。",
      make: act([(m) => `${m}は今、噴火警戒レベル1。レベルが上がるときは？`, (m) => `${m}はレベル1。友だちが「1つずつ上がるから、まだ大丈夫」と言う。正しいのは？`],
        [() => "段階を飛ばして上がることもある", () => "1つずつ上がるとは限らない"],
        [() => "かならず1つずつ、2→3→4と上がる", () => "レベル1の山は噴火しない", () => "下がるときだけ、段階を飛ばすことがある", () => "上がる前には、かならず前の日に知らせがある"],
        // 2026-12-28 から、まちがいにも「とは限らない」を入れる（正解の「1つずつ上がるとは限らない」だけが言い回しで当たらないように）
        [() => "1つずつ上がるとは限らないが、下がるときはかならず1つずつ下がる", () => "上がるとは限らないので、レベル1の山は噴火しない", () => "前ぶれがあるとは限らないが、レベル2を飛ばして上がることはない", () => "レベル1の山でも噴火するとは限らないので、情報は見なくてよい"]) },
    { id: "dosha", lv: 2, name: "雨の日の土石流", src: ["lv"],
      look: "噴火警報の「外」にある危険もあります。",
      why: "降雨時の土石流など、噴火警報の対象外の現象にも注意が必要です。そのときは大雨の情報など、ほかの情報にも気をつけます。",
      make: act([(m) => `火山灰が積もった${m}のふもとで、大雨がふっている。噴火警報は出ていない。どうする？`, (m) => `${m}のまわりに灰が積もったあと、大雨になった。気をつけることは？`],
        [() => "土石流に気をつけ、大雨の情報も確かめる", () => "噴火警報だけでなく、大雨の情報にも気をつける"],
        [() => "噴火警報が出ていないので、何も心配ない", () => "川の近くまで行って、水の量を見に行く", () => "噴火警戒レベルだけを見ていればよい", () => "雨で灰が流れるので、かえって安全になる"]) },
    { id: "karyu", lv: 2, name: "火砕流は見てからでは遅い", src: ["leaf"],
      look: "火砕流や火山泥流は、とても速く流れてきます。",
      why: "火砕流や融雪型火山泥流は、発生を確かめてから避難したのでは間に合いません。避難の呼びかけが出たら、早めに避難します。",
      make: act([(m) => `${m}に避難の呼びかけ。「火砕流が見えてから逃げればいい」は正しい？`, (m) => `雪の${m}のふもとに避難の呼びかけ。「泥流が見えてから動けばいい」は正しい？`],
        [() => "見てからでは間に合わないので、早めに避難する", () => "まちがい。発生を見てからの避難では間に合わない"],
        [() => "流れが見えてから、車で逃げれば間に合う", () => "家の2階に上がって、様子を見る", () => "流れは遅いので、歩いて見に行ってから決める", () => "正しい。まず自分の目で確かめるのがいちばん"]) },
    { id: "funseki", lv: 2, name: "大きな噴石", src: ["leaf", "yama"],
      look: "「風」と「大きさ」に注目しましょう。",
      why: "大きな噴石は、おおむね20〜30cm以上の大きさで、風の影響をほとんど受けずに火口から飛んできます。火口のまわりが危ないのは、このためです。",
      make: act([() => "火山の「大きな噴石」とは、どんなもの？", () => "火口のまわりが危ないわけの1つ「大きな噴石」とは？"],
        [() => "風に流されずに飛んでくる、20〜30cm以上の石", () => "風の影響をほとんど受けずに飛ぶ、大きな石"],
        [() => "風に乗って遠くの町までふる、細かい灰", () => "噴火のあと、雨で川を流れる泥", () => "冷えて固まった、平たい溶岩の板", () => "火口からわき出る、白い湯気"]) },
    { id: "chiiki", lv: 2, name: "規制の範囲は山ごと", src: ["lv", "yama"],
      look: "どの火山も、同じ範囲とは限りません。",
      why: "避難や入山規制の対象の地域や、具体的な対応は火山ごと・地域ごとにちがいます。それぞれの火山で決められていて、火山ごとのリーフレットで確かめられます。",
      make: act([(m) => `${m}に噴火警戒レベル3。どこまで入れないかを知るには？`, (m) => `${m}の規制の範囲を確かめたい。よい方法は？`],
        [() => "その火山ごとに決められた規制の範囲を確かめる", () => "その火山のリーフレットなど、公式の情報を見る"],
        [() => "どの火山も、火口から同じ距離と決まっている", () => "レベルの数字から、自分で範囲を決める", () => "SNSでいちばん広まった地図を見る", () => "看板が無ければ、どこまで入ってもよい"]) },
    { id: "tokubetsu", lv: 2, name: "特別警報はどれ？", src: ["info", "leaf"],
      look: "人が住む所に危険がせまるのは、どの警報でしょう。",
      why: "噴火警報（居住地域）は、特別警報に位置づけられています。レベル4・5のときに出されます。",
      make: act([(m) => `${m}について出る火山の情報のうち、「特別警報」にあたるのは？`, (m) => `${m}について出る情報のうち、特別警報はどれ？`, (m) => `${m}の情報。特別警報に位置づけられているのは？`],
        [() => "噴火警報（居住地域）"],
        [() => "噴火警報（火口周辺）", () => "噴火予報", () => "火山の状況に関する解説情報", () => "大雨注意報"]) },
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  // 2段目「どこが危ない？」の3つの分け方。レベルで答えが変わる種類（kw・jokyo・keiho）は問題ごとに決める
  // 種類を足したら GRP にも足す（QA が全部の種類にあるかを見る）
  const GROUPS = {
    kyoju: { name: "住む所まで危ない", sub: "レベル4・5。住む人の避難にかかわる" },
    kakou: { name: "火口のまわりが危ない", sub: "レベル2・3。山に入る人の規制にかかわる" },
    igai: { name: "レベルだけではわからない", sub: "レベル1でも・警報の外でも起きる危険" },
  };
  const GRP = { l5: "kyoju", l4: "kyoju", karyu: "kyoju", tokubetsu: "kyoju", l3: "kakou", l2: "kakou", funseki: "kakou", chiiki: "kakou", l1: "igai", jun: "igai", dosha: "igai" };
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "kw|2026-11-14:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = BY[kind];
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), freshTag(tag, CUE_FROM));
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, why: k.why, src: k.src.map((s) => SRC[s]), ...p, grp: p.grp || GRP[kind] || null };
  }
  // 同じ問題かを見分ける鍵（種類・山・場面・選び肢の組）
  const keyOf = (P) => `${P.kind}:${P.v}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2026-12-24 から上級の種類は前の日と重ならないよう回して選ぶ（上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2026-12-24";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  // 今日の5問（やさしい2・ふつう2・むずかしい1）。種類は重ねない
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級の3問（むずかしいだけ・今日の5問のむずかしいとは別の種類）
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const FUNKA = { CUE_FROM, KINDS, BY, GROUPS, GRP, LV, SRC, MTS, KW, KEIHO, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = FUNKA; else root.FUNKA = FUNKA;
})(typeof self !== "undefined" ? self : this);
