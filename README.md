# 勝手に告知 ストーリー生成

NEXT MOVE JAPAN「勝手に告知シリーズ」の Instagram ストーリー画像（1080×1920 PNG）をブラウザで作るツール。

## 使い方

```sh
python3 -m http.server 8000
# → http://localhost:8000 を開く
```

1. 「告知」「シリーズ紹介」からテンプレートを選ぶ
2. 文言を入力し、画像を選ぶ（位置・ズーム・比率を調整できる）
3. 「PNGを保存」でダウンロード

- 空欄の項目は描画されない。アカウント・主催などは改行で複数行にできる
- 長い行は自動で縮小。全体が収まらない場合も全体を縮小する
- スマホ対応。プレビューを上に固定したまま編集でき、「画像を保存」で共有メニューから写真に保存できる
- リンクスタンプは Instagram 側で追加する（画像下部を空けてある）
- フォントは Google Fonts（Noto Sans JP / Montserrat）を使うためネット接続が必要

## スマホで使うには

`localhost` はPC内でしか開けないため、どちらかで公開する。

- 同じWi-Fiのスマホから `http://<PCのIPアドレス>:8000` を開く（手軽な確認用）
- GitHub Pages などの静的ホスティングに置く（ビルド不要。ファイルをそのまま置けば動く）

## 装飾素材

`assets/source-bg.png`（1920x1080 の横長背景）から、ロゴと四隅の装飾を透過PNGとして切り出して使っている。
元画像を差し替えたら再生成する。

```sh
pip install pillow numpy
python3 tools/extract_assets.py
```

## 構成

- `index.html` 入力フォームとプレビュー
- `src/render.js` Canvas 描画（背景・装飾・ロゴ・本文レイアウト）
- `src/app.js` フォーム状態の管理と PNG 書き出し
- `assets/` 元背景と切り出した装飾
- `tools/extract_assets.py` 装飾の切り出しスクリプト
