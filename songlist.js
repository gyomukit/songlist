// 歌リスト。入力の読み取り、検索、リンクへの詰め込み。ブラウザと Node の両方で動く。
(function (root) {
  "use strict";

  // 1行を [曲名, アーティスト, タグ配列] に。
  // 書き方: 「曲名 / アーティスト #タグ」 または スプレッドシートから貼ったタブ区切り「曲名<TAB>アーティスト<TAB>タグ」
  function parseLine(line) {
    var raw = String(line || "").replace(/　/g, " ").trim();
    if (!raw) return null;
    var tags = [];
    var title, artist;
    if (raw.indexOf("\t") >= 0) {
      var c = raw.split("\t").map(function (x) { return x.trim(); });
      title = c[0]; artist = c[1] || "";
      (c[2] || "").split(/[,、\s#]+/).forEach(function (t) { if (t) tags.push(t); });
    } else {
      raw = raw.replace(/[#＃]([^\s#＃]+)/g, function (_, t) { tags.push(t); return ""; }).trim();
      var m = raw.split(/\s+[\/／]\s+|\s*／\s*/);
      if (m.length < 2) m = raw.split(/\s+[-–—]\s+/);
      title = m[0].trim(); artist = m.slice(1).join(" / ").trim();
    }
    if (!title) return null;
    return [title, artist, tags];
  }

  function parse(text) {
    var out = [], seen = {};
    String(text || "").split(/\r?\n/).forEach(function (l) {
      var s = parseLine(l);
      if (!s) return;
      var key = fold(s[0]) + "|" + fold(s[1]);
      if (seen[key]) return;
      seen[key] = 1;
      out.push(s);
    });
    return out;
  }

  function toText(songs) {
    return songs.map(function (s) {
      return s[0] + (s[1] ? " / " + s[1] : "") + (s[2] && s[2].length ? " " + s[2].map(function (t) { return "#" + t; }).join(" ") : "");
    }).join("\n");
  }

  // 検索用に、カタカナ→ひらがな、全角英数→半角、大文字→小文字、空白を除く
  function fold(s) {
    return String(s || "").normalize("NFKC")
      .replace(/[！-～]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); })
      .toLowerCase().replace(/[\s・･\-ー〜~'’!！?？.,、。]/g, "");
  }

  function search(songs, q, tag) {
    var f = fold(q);
    return songs.filter(function (s) {
      if (tag && s[2].indexOf(tag) < 0) return false;
      if (!f) return true;
      return fold(s[0]).indexOf(f) >= 0 || fold(s[1]).indexOf(f) >= 0 || s[2].some(function (t) { return fold(t).indexOf(f) >= 0; });
    });
  }

  function tags(songs) {
    var count = {};
    songs.forEach(function (s) { s[2].forEach(function (t) { count[t] = (count[t] || 0) + 1; }); });
    return Object.keys(count).sort(function (a, b) { return count[b] - count[a] || a.localeCompare(b, "ja"); })
      .map(function (t) { return { tag: t, n: count[t] }; });
  }

  function sortSongs(songs, by) {
    var i = by === "artist" ? 1 : 0;
    return songs.slice().sort(function (a, b) {
      return a[i].localeCompare(b[i], "ja") || a[1 - i].localeCompare(b[1 - i], "ja");
    });
  }

  // ---- リンクへの詰め込み(deflate して base64url) ----
  function b64url(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    var b = typeof btoa === "function" ? btoa(s) : Buffer.from(s, "binary").toString("base64");
    return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64url(str) {
    var b = str.replace(/-/g, "+").replace(/_/g, "/");
    while (b.length % 4) b += "=";
    var s = typeof atob === "function" ? atob(b) : Buffer.from(b, "base64").toString("binary");
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  function pipe(bytes, stream) {
    var r = new Blob([bytes]).stream().pipeThrough(stream);
    return new Response(r).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }

  // data: { name, title, songs }
  function encode(data) {
    var compact = { v: 1, n: data.name || "", t: data.title || "", s: data.songs.map(function (s) {
      return s[2] && s[2].length ? [s[0], s[1], s[2].join(",")] : (s[1] ? [s[0], s[1]] : [s[0]]);
    }) };
    var bytes = new TextEncoder().encode(JSON.stringify(compact));
    return pipe(bytes, new CompressionStream("deflate-raw")).then(function (z) { return "1" + b64url(z); });
  }

  function decode(str) {
    if (!str || str[0] !== "1") return Promise.reject(new Error("形式が違います"));
    return pipe(unb64url(str.slice(1)), new DecompressionStream("deflate-raw")).then(function (b) {
      var o = JSON.parse(new TextDecoder().decode(b));
      return { name: o.n || "", title: o.t || "", songs: (o.s || []).map(function (s) {
        return [String(s[0] || ""), String(s[1] || ""), s[2] ? String(s[2]).split(",") : []];
      }) };
    });
  }

  var api = { parseLine: parseLine, parse: parse, toText: toText, fold: fold, search: search, tags: tags, sortSongs: sortSongs, encode: encode, decode: decode };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Songlist = api;
})(this);
