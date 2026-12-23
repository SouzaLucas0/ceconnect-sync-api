// Estrutura do banco de configurações. Executada na inicialização (CREATE IF NOT EXISTS).
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS firebird_config (
  id            SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  host          TEXT NOT NULL,
  port          INTEGER NOT NULL DEFAULT 3050,
  database_path TEXT NOT NULL,
  username      TEXT NOT NULL,
  password      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS integration (
  module_key    TEXT PRIMARY KEY,
  credential_id UUID,
  enabled       BOOLEAN NOT NULL DEFAULT TRUE,
  schedules     TEXT[] NOT NULL DEFAULT '{}',
  empresa       CHAR(2) NOT NULL DEFAULT '01'
);

CREATE TABLE IF NOT EXISTS last_run (
  module_key  TEXT PRIMARY KEY,
  finished_at TIMESTAMPTZ NOT NULL,
  ok          BOOLEAN NOT NULL,
  mensagem    TEXT
);
`;
