const fence = (body: string) => `\`\`\`mermaid\n${body.trim()}\n\`\`\``;

/** Prepared answers for when no AI is available. The keys double as suggested questions. */
export const samples: Record<string, string> = {
  'OAuthログインの流れを図にして': `「外部アカウントでログイン」を押してから、ログインが終わるまでの流れです。

${fence(`sequenceDiagram
  participant U as ユーザー
  participant A as アプリ
  participant P as 認証サーバー
  U->>A: ログインを押す
  A->>P: 認可を依頼
  P-->>U: 同意画面を表示
  alt 同意した
    U->>P: 許可する
    P-->>A: 認可コードを返す
    A->>P: コードをトークンと交換
    P-->>A: アクセストークン
    A-->>U: ログイン完了
  else 拒否した
    P-->>A: エラーを返す
    A-->>U: ログイン画面に戻す
  end`)}

- **認可コード**は一度しか使えず、短時間で無効になります。
- トークンとの交換はサーバー側で行うと安全です。`,
  'ECサイトのテーブル設計を考えて': `会員、注文、商品を中心にした最小限の構成です。

${fence(`erDiagram
  USERS ||--o{ ORDERS : places
  USERS {
    int id PK
    string name
    string email
  }
  ORDERS ||--|{ ORDER_ITEMS : contains
  ORDERS {
    int id PK
    int user_id FK
    string status
    date ordered_at
  }
  PRODUCTS ||--o{ ORDER_ITEMS : appears_in
  PRODUCTS {
    int id PK
    string title
    int price
  }
  ORDER_ITEMS {
    int order_id FK
    int product_id FK
    int quantity
    int unit_price
  }`)}

価格は変わるので、\`ORDER_ITEMS\`に**購入時の単価**を残しておきます。`,
  '本番リリースの手順を図にして': `テストに通ったものだけを、少しずつ公開する流れです。

${fence(`flowchart LR
  A[変更を提出] --> B{テスト通過?}
  B -->|いいえ| A
  B -->|はい| C[ステージング]
  subgraph 本番環境
    C --> D[5%に公開]
    D --> E{エラー増加?}
    E -->|いいえ| F[全員に公開]
    E -->|はい| G[元に戻す]
  end`)}

最初の5%で問題を見つけられれば、影響を小さく抑えられます。`,
};
