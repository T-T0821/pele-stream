const fence = (body: string) => `\`\`\`mermaid\n${body.trim()}\n\`\`\``;

export const answers: Record<string, string> = {
  横長の図: `記事を公開するまでの流れです。

${fence(`flowchart LR
  A[下書き] --> B[レビュー] --> C{問題ない?}
  C -->|はい| D[画像を用意]
  C -->|いいえ| A
  D --> E[予約] --> F([公開])`)}

レビューで問題が見つかると下書きに戻ります。`,
  フローチャート: `注文処理の流れです。

${fence(`flowchart TD
  A[注文を受付] --> B{在庫はある?}
  B -->|ある| C[決済する]
  B -->|ない| D[入荷を待つ]
  D --> B
  subgraph 出荷センター
    C --> E[ピッキング]
    E --> F[梱包]
    F --> G[配送業者へ引き渡し]
  end
  G --> H([お客様に到着])`)}

在庫がない場合は、入荷後にもう一度確認します。`,
  シーケンス図: `エージェントがツールを呼ぶ流れです。

${fence(`sequenceDiagram
  participant U as ユーザー
  participant A as エージェント
  participant T as ツール
  U->>A: 質問する
  loop 答えが出るまで
    A->>T: ツールを呼ぶ
    T-->>A: 結果を返す
    A->>A: 結果を読む
  end
  alt 答えが見つかった
    A-->>U: 回答する
  else 見つからない
    A-->>U: 追加で質問する
  end`)}

ループの回数には上限を付けるのが安全です。`,
  クラス図: `会員と注文の関係です。

${fence(`classDiagram
  class Member {
    +String name
    +String email
    +order(item) Order
  }
  class Order {
    +int id
    +Date createdAt
    +cancel() void
  }
  class Item {
    +String title
    +int price
  }
  Member "1" --> "*" Order : 注文する
  Order "*" --> "*" Item : 含む`)}

1人の会員が複数の注文を持ちます。`,
  状態遷移図: `ジョブの状態です。

${fence(`stateDiagram-v2
  [*] --> 待機中
  待機中 --> 実行中 : 開始
  state 実行中 {
    [*] --> 取得
    取得 --> 解析
    解析 --> 保存
  }
  実行中 --> 完了 : 成功
  実行中 --> 失敗 : エラー
  失敗 --> 待機中 : 再試行
  完了 --> [*]`)}

失敗したジョブは待機中に戻ります。`,
};
