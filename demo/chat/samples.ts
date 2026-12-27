const fence = (body: string) => `\`\`\`mermaid\n${body.trim()}\n\`\`\``;

/** Prepared answers for when no AI is available. The keys double as suggested questions. */
export const samples: Record<string, string> = {
  'OAuthログインの流れを図にして': `「外部アカウントでログイン」を押してから、ログインが完了するまでの流れです。

${fence(`sequenceDiagram
  participant U as ユーザー
  participant A as アプリ
  participant P as 認証<br>サーバー
  U->>A: ログインを押す
  A->>P: 認可をリクエスト
  P-->>U: 同意画面を表示
  alt 同意した場合
    U->>P: アクセスを許可
    P-->>A: 認可コード
    A->>P: 認可コードを送信
    P-->>A: アクセストークン
    A-->>U: ログイン完了
  else 拒否した場合
    P-->>A: エラー
    A-->>U: ログイン画面を表示
  end`)}

- **認可コード**は一度しか使えず、有効期間も短く設定されています。
- アクセストークンの取得は、サーバー側で行うと安全です。`,
  'ECサイトのテーブル設計を考えて': `会員、注文、商品を中心にした最小限の構成です。

${fence(`erDiagram
  USERS ||--o{ ORDERS : "注文する"
  USERS {
    int id PK
    string name
    string email
  }
  ORDERS ||--|{ ORDER_ITEMS : "含む"
  ORDERS {
    int id PK
    int user_id FK
    string status
    date ordered_at
  }
  PRODUCTS ||--o{ ORDER_ITEMS : "注文される"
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

商品の価格は変わることがあるため、\`ORDER_ITEMS\`に**購入時の単価**を保存しています。`,
  '本番リリースの手順を図にして': `テストに合格した変更を、段階的に公開する流れです。

${fence(`flowchart LR
  A[プルリクエスト] --> B{テスト合格?}
  B -->|いいえ| A
  B -->|はい| C[ステージング]
  subgraph 本番環境
    C --> D[5%に先行公開]
    D --> E{エラー増加?}
    E -->|いいえ| F[全体に公開]
    E -->|はい| G[ロールバック]
  end`)}

先行公開の段階で問題に気づければ、影響を最小限に抑えられます。`,
};
