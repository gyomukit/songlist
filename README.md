# 歌リストメーカー

https://gyomukit.github.io/songlist/

歌える曲を入れると、リスナーが検索やリクエストに使える歌リストのリンクができます。
曲はリンクの # 以降に圧縮して入っているので、サーバーは使いません。

- `index.html` 作る画面と見る画面(`#sample` で見本、`#1...` で見る画面、`#edit1...` で直す画面)
- `songlist.js` 読み取り・検索・リンクへの詰め込み
- `test.js` `node test.js` でテスト
