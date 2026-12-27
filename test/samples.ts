export const samples: Record<string, string> = {
  flowchart: `flowchart TD
  A[User sends message] --> B{Need tools?}
  B -->|Yes| C[Call tool]
  B -->|No| D[Write answer]
  C --> E[(Database)]
  E --> D
  subgraph Output
    D --> F([Stream tokens])
    subgraph Inner
      F --> G[Done]
    end
  end
  classDef hot fill:#f96,stroke:#333
  class C hot`,
  sequence: `sequenceDiagram
  participant U as User
  participant A as Agent
  U->>A: Ask question
  loop until done
    A->>T: call tool
    T-->>A: result
  end
  alt ok
    A-->>U: answer
  else fail
    A-->>U: error
  end`,
  class: `classDiagram
  class Animal {
    +String name
    +eat() void
  }
  Animal <|-- Dog
  namespace Farm {
    class Cow {
      +moo()
    }
  }`,
  state: `stateDiagram-v2
  [*] --> Idle
  Idle --> Running : start
  state Running {
    [*] --> Fetch
    Fetch --> Parse
  }
  note right of Idle
    waits for {input
  end note
  Running --> [*]`,
  er: `erDiagram
  USER ||--o{ POST : writes
  USER {
    int id PK
    string name
  }
  POST }o--|| TAG : has`,
  requirement: `requirementDiagram
  requirement login {
    id: 1
    text: users can log in
  }
  element app {
    type: service
  }
  app - satisfies -> login`,
  c4: `C4Context
  Person(user, "User")
  System_Boundary(b, "Backend") {
    System(api, "API")
    System(db, "DB")
  }
  Rel(user, api, "calls")`,
  block: `block-beta
  columns 2
  a b
  block:group
    c d
  end
  e`,
  pie: `pie title Pets
  "Dogs" : 386
  "Cats" : 85`,
  gantt: `gantt
  title Plan
  dateFormat YYYY-MM-DD
  section Build
  Core :a1, 2026-01-01, 10d
  React :after a1, 5d`,
  mindmap: `mindmap
  root((Topic))
    One
      Deep
    Two`,
  multilineLabel: `flowchart LR
  A["first line
  second line
  third line"] --> B
  B --> C`,
};
