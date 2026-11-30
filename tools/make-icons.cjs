// アプリのアイコン（icon-192.png・icon-512.png）を作る。紺の地に、くじの券と、● と ▲ の人（くじびき市民会議）。
// 使い方: node tools/make-icons.cjs（qa/ の playwright を使う）
const path = require("path");
const { chromium } = require(path.join(__dirname, "..", "qa", "node_modules", "playwright"));
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  for (const s of [192, 512]) {
    const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" fill="#123554"/>
      <rect x="16" y="18" width="68" height="34" rx="6" fill="#f6d77a"/><circle cx="16" cy="35" r="6" fill="#123554"/><circle cx="84" cy="35" r="6" fill="#123554"/>
      <text x="50" y="43" font-size="22" font-weight="900" text-anchor="middle" fill="#123554" font-family="sans-serif">くじ</text>
      <circle cx="30" cy="74" r="10" fill="#6fa0ff"/><path d="M50 62 L62 84 L38 84Z" fill="#f0a35e"/><circle cx="72" cy="74" r="10" fill="#6fa0ff"/></svg></body>`);
    await p.screenshot({ path: path.join(__dirname, "..", `icon-${s}.png`), clip: { x: 0, y: 0, width: s, height: s } });
  }
  await b.close();
})();
