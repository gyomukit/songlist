// node test.js
const assert = require("assert");
const S = require("./songlist.js");
let n = 0;
const t = (name, fn) => { fn(); n++; };

t("スラッシュ区切りとタグ", () => assert.deepStrictEqual(S.parseLine("ひかりの方へ / 青野ミナト #バラード #冬"), ["ひかりの方へ", "青野ミナト", ["バラード", "冬"]]));
t("全角スラッシュ", () => assert.deepStrictEqual(S.parseLine("サイダー／白石かえで"), ["サイダー", "白石かえで", []]));
t("曲名にスラッシュ", () => assert.deepStrictEqual(S.parseLine("A/B / 歌手"), ["A/B", "歌手", []]));
t("ハイフン区切り", () => assert.deepStrictEqual(S.parseLine("ただいま - 森川そら"), ["ただいま", "森川そら", []]));
t("タブ区切り", () => assert.deepStrictEqual(S.parseLine("曲\t歌手\tアニソン、ボカロ"), ["曲", "歌手", ["アニソン", "ボカロ"]]));
t("曲名だけ", () => assert.deepStrictEqual(S.parseLine("曲名だけ"), ["曲名だけ", "", []]));
t("空行", () => assert.strictEqual(S.parseLine("  "), null));
t("重複を除く", () => assert.strictEqual(S.parse("サイダー / 白石\nｻｲﾀﾞｰ / 白石\nサイダー / 白石").length, 1));
t("ゆるい検索", () => {
  const songs = S.parse("ねむれない夜 / 青野ミナト #バラード\nサイダー / 白石かえで #アップテンポ\nＨＥＬＬＯ / 森川");
  assert.strictEqual(S.search(songs, "ネムレナイ").length, 1);
  assert.strictEqual(S.search(songs, "hello").length, 1);
  assert.strictEqual(S.search(songs, "みなと").length, 1);
  assert.strictEqual(S.search(songs, "", "バラード").length, 1);
  assert.strictEqual(S.search(songs, "").length, 3);
});
t("タグの集計", () => {
  const songs = S.parse("a #x\nb #x #y\nc #y\nd #x");
  assert.deepStrictEqual(S.tags(songs), [{ tag: "x", n: 3 }, { tag: "y", n: 2 }]);
});
t("テキストに戻す", () => {
  const txt = "曲 / 歌手 #t1 #t2\n曲名だけ";
  assert.strictEqual(S.toText(S.parse(txt)), txt);
});

(async () => {
  const data = { name: "青野ミナト", title: "歌えるリスト", songs: S.parse("ひかりの方へ / 青野ミナト #バラード\nサイダー / 白石かえで\n曲名だけ") };
  const code = await S.encode(data);
  assert.ok(/^1[A-Za-z0-9_-]+$/.test(code));
  assert.deepStrictEqual(await S.decode(code), data);
  n++;
  // 300曲でリンクの長さを確かめる
  const many = [];
  for (let i = 0; i < 300; i++) many.push([`テスト曲その${i}番`, `アーティスト${i % 40}`, i % 3 ? ["アニソン"] : []]);
  const big = await S.encode({ name: "x", title: "y", songs: many });
  console.log("300曲のリンクの長さ:", big.length, "文字");
  assert.ok(big.length < 8000);
  n++;
  await assert.rejects(S.decode("xyz"));
  n++;
  console.log(n + " 件すべて通りました");
})().catch(e => { console.error(e); process.exit(1); });
