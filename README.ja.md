# pele-stream

AIが**出力している途中の**Mermaidを、リアルタイムで図として表示するライブラリです。

Obsidianチームの高速なMermaid描画エンジン[Pele](https://pele.run)をベースに、ストリーミング表示に対応させています。[Streamdown](https://streamdown.ai)、react-markdown、フレームワークなしのJavaScriptで使えます。

[デモサイト](https://t-t0821.github.io/pele-stream/) · [English](./README.md)

![チャットの回答の中で、シーケンス図が1行ずつ描画されていく様子](./docs/chat.gif)

## 解決する課題

出力途中のMermaidは、多くの場合、構文として不完全です。`subgraph`や`loop`、`class {`が始まると、対応する`end`や`}`を受信するまで構文エラーになり、図の更新が止まります。また、`subgra`のような入力途中の行がノードとして解釈され、不要なノードが表示されることもあります。

pele-streamは、受信が完了した行だけを使い、閉じられていないブロックを自動で補完します。そのため、図が1行ごとに更新されます。

比較結果、React単体やreact-markdownでの使い方、オプションの一覧は[英語版](./README.md)にあります。

## Streamdownで使う

npmにはまだ公開していないため、GitHubからインストールします。

```sh
npm install github:T-T0821/pele-stream
```

```tsx
import { Streamdown } from 'streamdown';
import { createPeleRenderer } from 'pele-stream/streamdown';
import 'pele-stream/styles.css';

// コンポーネントの外で一度だけ作成します
const renderer = createPeleRenderer({
  labels: { copy: 'コピー', copied: 'コピー済み', download: 'SVG保存', fullscreen: '拡大', close: '閉じる' },
});
const plugins = { renderers: [renderer] };

<Streamdown isAnimating={isStreaming} plugins={plugins}>
  {markdown}
</Streamdown>;
```

`isAnimating`は必ず指定してください。指定しないと、Streamdownが出力途中のコードブロックを判別できません。

「停止」ボタンなどで回答が中断された場合は、そのメッセージの`isAnimating`を`true`のままにしてください。途中の図がエラーにならず、中断した時点までの表示が残ります。

## レスポンシブ対応

図のレイアウトは、表示幅に合わせて自動で変わります。表示幅が640px未満で図が収まらない場合、横向きのフローチャート、状態遷移図、クラス図は縦向きになり、長いラベルは折り返されます。表示幅が変わると、図も再描画されます。レイアウトを変更できない種類の図は、縮小して表示します。

- 向きを固定する場合: `options: { autoDirection: false }`
- 切り替わる幅（640px）を変更する場合: `options: { directionBreakpoint: 800 }`

## 安全性

AIの出力は信頼できない入力として扱います。そのため、図の中のリンクと外部画像は、デフォルトで無効になっています。

## ライセンス

MITライセンスです。本プロジェクトは、Obsidian、Pele、Vercelとは関係のない非公式のものです。
