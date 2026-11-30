# kuji-kaigi

くじびき市民会議をつくろう：手を挙げた人の「池」から、わく（グループごとの人数）を守って会議の人をくじで選ぶと、グループによって選ばれやすさに差が出ることを確かめる学習ゲーム。

- 遊ぶ：<https://satou-aaaaa.github.io/kuji-kaigi/>
- わくを守ると、1人の選ばれやすさは「わく÷そのグループの人数」。わくなしのくじなら、だれでも「会議の人数÷池の人数」。数はその場の計算と、くじを1000回引いた結果で出します（決め打ちしません）。
- 出典：Flanigan, Gölz, Gupta, Hennig, Procaccia (2021) "Fair algorithms for selecting citizens' assemblies", Nature 596, 548–552（<https://pmc.ncbi.nlm.nih.gov/articles/PMC8387237/>）。わくは守ったまま、いちばん選ばれにくい人の確率をなるべく上げる計算の紹介。
- 池の人数・グループは作り話です。政党・政治家・国の名前は出しません。実際の市民会議では、わくに幅があったり何種類も重なったりして、数が変わることがあります。
- 関連：みんなの意見マップ（<https://satou-aaaaa.github.io/iken-map/>）
- 記録は遊ぶ人のブラウザ（localStorage）だけ。外へ記録を送りません（外から読むのは文字の形の Google Fonts だけ）。

検査：`node qa/run.mjs`（AGENTS.md）
