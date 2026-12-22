# SQL Import & Schema Mapping Guide

Swiggy Bites treats uploaded `.sql` files as untrusted input and processes them through a multi-stage isolated pipeline (`server/src/import/sqlImporter.ts`).

## Workflow in `/admin/data`
1. **Upload or Paste SQL**: Drag and drop a `.sql` file (e.g. `data/imports/sample_campus_import.sql`) or paste SQL statements.
2. **Security Filtering**: Statements containing `ATTACH DATABASE`, `DETACH`, `PRAGMA`, `load_extension`, `INTO OUTFILE/DUMPFILE`, `LOAD_FILE`, `COPY ... FROM PROGRAM`, `xp_cmdshell`, `CREATE/ALTER/DROP USER|ROLE`, `GRANT/REVOKE`, `CREATE EXTENSION`, or `DROP DATABASE` are rejected before execution.
3. **Dialect Detection & Normalisation**: Automatically detects `SQLITE`, `POSTGRESQL`, or `MYSQL`, converting common idioms (`AUTO_INCREMENT`, `SERIAL`, `::type`, `BOOLEAN`, backticks, `ENGINE=...`) for isolated staging.
4. **Isolated Staging & Introspection**: Executes into a temporary staging database (`data/staging/stage_<id>.db`), inspects tables, column types, row counts, and null counts, and suggests canonical mappings (e.g. `vendors` → `restaurants`, `menu_items` → `dishes`, `videos` → `bites_media`).
5. **Review & Promotion**: Review table/column mappings in the UI and click **Confirm & Promote to Primary Database**. Derived tables (`customer_preferences`, `campus_trends`) are automatically recomputed, and the Bites feed updates without code changes.
