# Entity Relationship Diagram

Render this in GitHub (Mermaid is supported in `.md` files), or paste it into https://mermaid.live and export a PNG as `docs/ERD.png`.

```mermaid
erDiagram
    USERS ||--o{ ALLOTMENTS : receives
    BLOCKS ||--o{ ROOMS : contains
    ROOMS ||--o{ ALLOTMENTS : assigned
    USERS ||--o{ MEAL_RATINGS : gives
    MESS_MENU ||--o{ MEAL_RATINGS : receives
    USERS ||--o{ COMPLAINTS : submits
    USERS ||--o{ DUES : owes

    USERS { bigint user_id PK  varchar full_name  varchar email UK  text password_hash  varchar role }
    BLOCKS { bigint block_id PK  varchar block_name UK }
    ROOMS { bigint room_id PK  bigint block_id FK  varchar room_number  int capacity }
    ALLOTMENTS { bigint allotment_id PK  bigint user_id FK  bigint room_id FK  date allotment_date  date vacate_date }
    MESS_MENU { bigint menu_id PK  date menu_date  varchar meal_type  text meal_description  boolean is_closed }
    MEAL_RATINGS { bigint rating_id PK  bigint user_id FK  bigint menu_id FK  int rating  text feedback }
    COMPLAINTS { bigint complaint_id PK  bigint user_id FK  varchar title  text description  varchar status  text warden_remark }
    DUES { bigint due_id PK  bigint user_id FK  date due_month  numeric amount  varchar status  date paid_date }
```
