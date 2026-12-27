# pele-stream

AIが**書いている途中の**Mermaidを、書けたところまで図にするライブラリです。

Obsidianチームの高速なMermaid描画エンジン[Pele](https://pele.run)に、ストリーミング対応を足しています。[Streamdown](https://streamdown.ai)、react-markdown、素のJavaScriptで使えます。

[English](./README.md)

![チャットの返答の中で、シーケンス図が1行ずつ育つ様子](./docs/chat.gif)

## なぜ必要か

途中まで書かれたMermaidは、たいてい文法として正しくありません。`subgraph`や`loop`、`class {`が始まると、対応する`end`や`}`が届くまで解析できず、図が止まります。逆に`subgra`のような書きかけの行は1つのノードとして解釈され、余計な箱が出ます。

pele-streamは書き終わった行だけを使い、開いたままのブロックを補って描きます。図は1行ずつ育ちます。

比較の数値、React単体やreact-markdownでの使い方、オプションの一覧は[英語版](./README.md)にあります。

## Streamdownで使う

```sh
npm install pele-stream
```

```tsx
import { Streamdown } from 'streamdown';
import { createPeleRenderer } from 'pele-stream/streamdown';
import 'pele-stream/styles.css';

// コンポーネントの外で一度だけ作ります
const renderer = createPeleRenderer({
  labels: { copy: 'コピー', copied: 'コピーしました', download: 'SVG保存', fullscreen: '拡大', close: '閉じる' },
});
const plugins = { renderers: [renderer] };

<Streamdown isAnimating={isStreaming} plugins={plugins}>
  {markdown}
</Streamdown>;
```

`isAnimating`は必ず渡してください。渡さないと、どのコードブロックが書きかけなのかをStreamdownが判別できません。

「止める」ボタンなどで返答が途中で終わったときは、そのメッセージの`isAnimating`を`true`のままにしてください。書きかけの図がエラーにならず、描けたところまで残ります。

## 横幅への対応

図は表示幅に合わせて形を変えます。幅が640px未満で収まらないときは、横向きのフローチャート、状態遷移図、クラス図が縦向きになり、長い文字は折り返します。幅が変わると描き直します。向きを固定したい場合は`options: { autoDirection: false }`を、640pxの境目を変えたい場合は`options: { directionBreakpoint: 800 }`のように渡してください。並べ替えられない種類の図は、縮小して収めます。

## 安全性

AIの出力は信頼できない入力として扱い、図の中のリンクと外部画像は初期設定で無効です。

## ライセンス

MIT。Obsidian、Pele、Vercelとは提携関係にありません。
