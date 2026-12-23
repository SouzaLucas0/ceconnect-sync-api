// Estrutura do banco. Só o status da última execução fica aqui.
// Configuração (Firebird e integrações) fica em params.json (ver params.store.ts).
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS last_run (
  module_key  TEXT PRIMARY KEY,
  finished_at TIMESTAMPTZ NOT NULL,
  ok          BOOLEAN NOT NULL,
  mensagem    TEXT
);
`;
