# 7機能をまとめて使う

一例として、図書館の企画に「創造性」と「実行性」を重ねます。ここでは創造性を最優先し、同点のときに実行性で選びます。

~~~json
{
  "topic":"閉館後の図書館を活用する企画を作って",
  "needs":{"creat":3,"prod":2},
  "candidates":["02","32","77"],
  "context":"proposal",
  "document":"internal-proposal",
  "persona":"end_user",
  "magic":{"commonPeople":"on","dykwim":"off"},
  "delivery":{"primaryActor":"夜勤明けの人","successCondition":"ひとりで参加できる"}
}
~~~

上のJSONを request.json に保存し、Node.js 22以上で実行します。

~~~sh
node compile.mjs < request.json
~~~

PowerShell 7 なら次を使えます。

~~~powershell
Get-Content -Raw -Encoding utf8 request.json | node compile.mjs
~~~

AIには出力の prompt を渡します。ファイル作成やAIへの送信は呼び出し側が行います。相談内容は prompt に含まれます。抽選を再利用するには needs・candidates・fixed・exclude を外し、返った receipt を同じ入力に追加します。設定と依頼は別途保持してください。

## GitHubを読むAIの手順

コードが使えない場合も次の順で適用します。必須は topic（依頼）だけです。回答は依頼された形式で返します。

1. **4軸**　[特性値](perspectives.json)は eval（評価性）、prosp（展望性）、creat（創造性）、prod（実行性）の各0〜100。固定する1件だけを下記の優先順位で選び、残りは重複なしの無作為抽選です。乱数が使えないときは任意選択と明記します。
2. **文脈**　選んだ3件について[使い方](cues.json)を読み、下の文脈表の @ に数値表の focus を入れます。86件×5用途の430通りをその場で組み立てる公開用の短い指示です。context 省略時は命名、比較、提案、構造の手掛かりを順に探し、該当しなければ default。
3. **Dynamic Brief**　brief の指定を優先。自動時は文書の種類に100、依頼文の該当分野に70、期待する行動の該当分野に15を加え、最上位を選びます。該当なしは working。キーワードと同点時の順序は [compile.mjs](compile.mjs) を参照。
4. **Magical Words**　magic で各項目を auto・on・off に指定。省略時は自動です。短い依頼、分析や運用、実装や計画や決定、当事者の指定、創作、レビューや成功条件の指定に応じて下表の順に各補正を判定します。
5. **Document Commands**　document を指定したら該当する文書の項目を満たします。推奨形式より利用者の指定を優先します。実際に生成していないファイルを納品済みと扱いません。
6. **Delivery Contract**　delivery に scene（場面）、primaryActor（当事者）、expectedAction（行動）、successCondition（達成の目印）、blockingFactor（障害）を必要な分だけ入れます。欠けた情報を推測で確定しません。
7. **Persona**　persona で判断の観点を一つ追加。誰が読み、何をするのかは delivery を優先します。

三つの視点を同じ条件で独立に試し、見方が分かれるところを比較して一つにまとめます。依頼が探索なら [READMEの探索手順](README.md#探索を依頼されたaiへ) も使います。単純な抽選や前回の続きを扱う既存コマンドは従来どおり使えます。


## 固定枠の優先順位と抽選後の構成

- 自然語では「創造性を最優先、次に展望性と実行性を同じ優先度で」のように頼めます。コードでは needs の3→2→1の順に比較します。0と省略は比較対象外です。同じ優先度の軸は合計で比べ、同点の候補だけを次の段階に進めます。最後まで同点ならID昇順です。旧方式の加重合計から変わったため、同じ needs でも固定枠が変わる場合があります。
- candidates は固定枠だけを絞り、exclude は全枠から除外します。優先順位がなければ compile は3件抽選。IDを指定するなら needs と candidates の代わりに fixed を0〜3件指定します。
- priorities は入力した優先順位。receipt だけの再生では元の優先順位が分からないため null です。旧記録も再抽選せず復元できます。
- compile・route・explore の選出結果の composition に、各IDの特性値 individual、各軸の算術平均を四捨五入した average、4平均のばらつきを表す balanceIndex が入ります。指数は100から母標準偏差の1.65倍を引き、0〜100に収めて四捨五入します。高いほど4軸の差が小さいことを示します。作品の評価には使いません。
- 例として64・45・49の平均は評価性77、展望性85、創造性71、実行性72、バランス指数91。優先順位は抽選結果の目標値ではありません。偶然の2枠を平均に合わせて引き直すことはしません。

## 文脈

|ID|用途別の指示|
|---|---|
|default|「@」が効く場面を一つ描く|
|proposal|「@」が採用の決め手になる相手と試し方を示す|
|comparison|「@」の違いでどこから優劣が入れ替わるか比べる|
|naming|「@」を暗示する候補を実際に呼ぶ場面で試す|
|structure|「@」を変える最小の配置変更と波及先を追う|

## Dynamic Brief

|ID|成果物の方針|
|---|---|
|decision|何を選ぶか、逆転条件まで示す|
|analysis|観察から説明できることと別の解釈を分ける|
|implementation|手順を試せる形にし検証方法を添える|
|planning|依存順に節目と終了条件を置く|
|review|問題を影響の大きい順に挙げ修正案を示す|
|operations|平常時と例外時の動きを描く|
|creative|独自の仕掛けが伝わる完成例を出す|
|working|指定された仕事をそのまま仕上げる|

## Magical Words

|ID|名称|補正|
|---|---|---|
|dykwim|Do You Know What I Mean?|省略された指示対象を文脈で補い、重要な曖昧さだけ確認|
|wgo|What’s Going On|経緯と利害を分け、観測と推測を区別|
|wtwn|What the World Needs Now|誰が引き受ければ動き出すか示す|
|commonPeople|Common People|初めて見る人がつまずく言葉を直す|
|feelItAllAround|Feel It All Around|受け手の感覚と周囲への影響を点検|
|isThisIt|Is This It?|依頼に照らし、結論を変える欠落がないか確かめる|

## Persona

|ID|役割|着眼点|
|---|---|---|
|consultant|戦略コンサルタント|推奨を変える条件を示す|
|executive|経営者|何に資源を割き何をやめるか決める|
|entrepreneur|起業家|最初の顧客で検証する方法を示す|
|cto|CTO / アーキテクト|依存先と保守上の代償を示す|
|analyst|データアナリスト|母数と比較条件を確かめる|
|designer|UXデザイナー|操作に迷う瞬間を具体化する|
|creative_director|編集者 / クリエイティブD|冒頭の引力と読み終えた時の余韻を整える|
|researcher|学術研究者|反証可能な仮説と限界を示す|
|innovator|イノベーター|慣習を一つ外し試せる案にする|
|end_user|エンドユーザー|使う日の言葉で手間と利点を述べる|

## Document Commands

|ID|文書|Brief|推奨形式|確認する内容|
|---|---|---|---|---|
|deliverable-suite|複合成果物パッケージ|working|個別指定|構成一覧と各成果物の対応、共通の数値を照合|
|customer-proposal|顧客向け提案書|decision|pptx|顧客の困り事、導入前後、試行範囲、採否|
|internal-proposal|社内企画・提案書|decision|pptx|社内課題、必要資源、責任者、決裁事項|
|selection-proposal|比較・選定提案書|decision|pptx|候補一覧、足切り条件、推奨理由|
|service-deck|サービス紹介・営業説明資料|decision|pptx|利用場面、提供範囲、利用開始まで|
|rfp-response|RFP・RFI回答書|decision|docx|要求番号、回答、証跡、例外を対応付ける|
|approval-request|稟議・承認依頼書|decision|docx|決裁対象、金額、期限、代替案|
|internal-agenda|社内MTGアジェンダ|planning|docx|議題ごとの持ち時間、担当、決めること|
|customer-agenda|顧客MTGアジェンダ|planning|docx|面談の狙い、質問、持ち帰る事項|
|minutes|議事録|operations|docx|決定、保留、担当と期限を分離|
|decision-memo|論点・意思決定メモ|decision|docx|選択肢、判断根拠、再判断の条件|
|project-plan|プロジェクト計画書|planning|docx|達成条件、節目、依存と責任|
|implementation-plan|詳細実装計画書|implementation|docx|実装順、変更範囲、試験と切り戻し|
|implementation-procedure|詳細実装手順書|implementation|docx|事前確認、操作、正常時の表示、失敗時の処置|
|wbs|WBS|planning|xlsx|作業を親子に分け、先行作業と完了条件を記入|
|roadmap|ロードマップ|planning|pptx|時期別の到達点と移行判断|
|migration-plan|移行計画書|planning|docx|移行前後の照合、切替、復旧判断|
|requirements|要件定義書|implementation|docx|利用者別の要求と受入例|
|basic-design|基本設計書|implementation|docx|構成、主要な処理、外部境界|
|detailed-design|詳細設計書|implementation|docx|入出力、分岐、異常時の状態|
|system-architecture|システム構成書|implementation|docx|構成要素、通信経路、障害の波及|
|ui-spec|UI仕様書|implementation|docx|画面ごとの状態遷移、文言、操作後の変化|
|api-data-spec|API・データ仕様書|implementation|md|型、必須項目、応答例、失敗例|
|operations-plan|運用計画書|operations|docx|頻度、当番、監視と連絡先|
|user-manual|操作マニュアル|operations|docx|目的ごとの操作、完了の見分け方、やり直し|
|admin-manual|管理者マニュアル|operations|docx|権限、設定、監査、復旧|
|test-plan-spec|テスト計画・仕様書|review|xlsx|前提、入力、操作、期待値をケース別に記す|
|qa-report|QAレポート|review|docx|実測、合否、未実施、残る影響|
|handover|完全引継ぎ書|operations|docx|現状、未完了、次の担当者の初動|
|research-report|調査・検証レポート|analysis|docx|問い、資料の出所、観察、限界|
|comparison-report|比較・選定レポート|decision|xlsx|共通条件、比較表、選び分け|
|risk-assessment|リスク評価書|analysis|xlsx|発生条件、影響、予防、残留リスク|
|cost-benefit|費用対効果分析書|decision|xlsx|費用内訳と効果を同じ期間で比べ感度を示す|
|customer-email|顧客メール・返信案|working|txt|件名、相手の利点、依頼、回答期限|
|internal-message|社内連絡・上申文|working|txt|要件、担当、次の行動を短く|
|skill|Skill定義|implementation|md|発動条件、入力、処理、終了条件|
|agents|Agent Instructions|implementation|md|対象範囲、優先順位、禁止事項、確認方法|
|system-prompt|System Prompt／Custom Instructions|implementation|md|役割、適用条件、例外、出力|
|prompt-pack|Prompt Pack／Prompt Template|implementation|md|用途ごとに変数と入出力例を対にする|
|tool-spec|Tool／Capability仕様書|implementation|md|引数、戻り値、副作用、境界例|
|evaluation|AI評価・QAテストケース|review|md|評価尺度、根拠、条件別の判定|
