const fence = (body: string) => `\`\`\`mermaid\n${body.trim()}\n\`\`\``;

export const answers: Record<string, string> = {
  横長フロー: `記事を公開するまでの流れです。

${fence(`flowchart LR
  A[下書き] --> B[レビュー] --> C{問題なし?}
  C -->|はい| D[画像を準備]
  C -->|いいえ| A
  D --> E[公開予約] --> F([公開])`)}

レビューで問題が見つかると下書きに戻ります。`,
  フローチャート: `注文処理の流れです。

${fence(`flowchart TD
  A[注文受付] --> B{在庫あり?}
  B -->|はい| C[決済]
  B -->|いいえ| D[入荷待ち]
  D --> B
  subgraph 出荷センター
    C --> E[ピッキング]
    E --> F[梱包]
    F --> G[配送業者へ引き渡し]
  end
  G --> H([配達完了])`)}

在庫がない場合は、入荷後に在庫を再確認します。`,
  シーケンス図: `AIエージェントがツールを呼び出す流れです。

${fence(`sequenceDiagram
  participant U as ユーザー
  participant A as AI
  participant T as ツール
  U->>A: 質問
  loop 回答できるまで
    A->>T: ツールを呼び出す
    T-->>A: 結果を返す
    A->>A: 結果を確認
  end
  alt 回答できる場合
    A-->>U: 回答
  else 情報が足りない場合
    A-->>U: 追加の質問
  end`)}

ループの回数には上限を設けておくと安全です。`,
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
  Member "1" --> "*" Order : 注文
  Order "*" --> "*" Item : 含む`)}

1人の会員が複数の注文を行えます。`,
  状態遷移図: `ジョブの状態遷移です。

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

失敗したジョブは、再試行すると待機中に戻ります。`,
};
