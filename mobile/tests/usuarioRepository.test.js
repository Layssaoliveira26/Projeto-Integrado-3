const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { DatabaseSync } = require("node:sqlite");

function criarSqliteEmMemoria() {
  const nativeDb = new DatabaseSync(":memory:");
  const sanitize = (params = []) =>
    (params || []).map((v) => (v === undefined ? null : v));

  return {
    nativeDb,
    txCalls: 0,
    async execAsync(sql) {
      nativeDb.exec(sql);
    },
    async runAsync(sql, params = []) {
      const stmt = nativeDb.prepare(sql);
      return stmt.run(...sanitize(params));
    },
    async getFirstAsync(sql, params = []) {
      const stmt = nativeDb.prepare(sql);
      return stmt.get(...sanitize(params)) || null;
    },
    async getAllAsync(sql, params = []) {
      const stmt = nativeDb.prepare(sql);
      return stmt.all(...sanitize(params));
    },
    async withTransactionAsync(fn) {
      this.txCalls += 1;
      nativeDb.exec("BEGIN");
      try {
        const res = await fn();
        nativeDb.exec("COMMIT");
        return res;
      } catch (err) {
        try {
          nativeDb.exec("ROLLBACK");
        } catch {}
        throw err;
      }
    },
  };
}

function carregarUsuarioRepository(dbMock) {
  const repoPath = path.resolve(__dirname, "../src/repositories/usuarioRepository.js");
  let codigo = fs.readFileSync(repoPath, "utf8");
  codigo = codigo
    .replace(/import\s+\{([^}]+)\}\s+from\s+["']\.\.\/database["'];?/g, 'const {$1} = require("../database");')
    .replace(/export\s+const\s+(\w+)\s*=/g, "const $1 = exports.$1 =")
    .replace(/export\s+default\s+/g, "module.exports.default = ");

  const sandbox = {
    module: { exports: {} },
    exports: {},
    require: (id) => {
      if (id === "../database") {
        return {
          getDbConnection: async () => dbMock,
          initDb: async () => {},
        };
      }
      throw new Error(`Unexpected require: ${id}`);
    },
    Date,
    Math,
    JSON,
    String,
  };
  sandbox.exports = sandbox.module.exports;
  vm.runInNewContext(codigo, sandbox);
  return sandbox.module.exports;
}

test("salvarUsuarioLocal migra referências dependentes em transação antes de remover usuário duplicado por e-mail", async () => {
  const db = criarSqliteEmMemoria();
  await db.execAsync(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE usuarios (
      id TEXT PRIMARY KEY NOT NULL,
      nome TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      foto_url TEXT,
      foto_local TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE obras (id TEXT PRIMARY KEY, usuario_id TEXT NOT NULL REFERENCES usuarios(id), nome TEXT);
    CREATE TABLE medicoes (id TEXT PRIMARY KEY, usuario_id TEXT NOT NULL REFERENCES usuarios(id));
    CREATE TABLE fotografias (id TEXT PRIMARY KEY, usuario_id TEXT REFERENCES usuarios(id));
    CREATE TABLE fila_sincronizacao (id TEXT PRIMARY KEY, tabela_referencia TEXT, registro_id TEXT, operacao TEXT, payload TEXT, status TEXT, tentativas INTEGER, usuario_id TEXT NOT NULL REFERENCES usuarios(id), created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE historico_datas_obra (id TEXT PRIMARY KEY, usuario_id TEXT NOT NULL REFERENCES usuarios(id));
  `);

  await db.runAsync(
    "INSERT INTO usuarios (id, nome, email) VALUES (?, ?, ?)",
    ["old-id", "Usuário Antigo", "Engenheiro@Metria.com"]
  );
  await db.runAsync("INSERT INTO obras (id, usuario_id, nome) VALUES (?, ?, ?)", ["obra-1", "old-id", "Escola"]);
  await db.runAsync("INSERT INTO medicoes (id, usuario_id) VALUES (?, ?)", ["med-1", "old-id"]);
  await db.runAsync("INSERT INTO fotografias (id, usuario_id) VALUES (?, ?)", ["foto-1", "old-id"]);
  await db.runAsync(
    "INSERT INTO fila_sincronizacao (id, tabela_referencia, registro_id, operacao, payload, status, tentativas, usuario_id) VALUES (?, 'obras', 'obra-1', 'create', '{}', 'pendente', 0, ?)",
    ["fila-1", "old-id"]
  );
  await db.runAsync("INSERT INTO historico_datas_obra (id, usuario_id) VALUES (?, ?)", ["hist-1", "old-id"]);

  const repo = carregarUsuarioRepository(db);
  const salvo = await repo.salvarUsuarioLocal({
    id: "new-id",
    nome: "Usuário Novo",
    email: "engenheiro@metria.com",
  });

  assert.equal(db.txCalls, 1);
  assert.equal(salvo.id, "new-id");
  assert.equal(await db.getFirstAsync("SELECT * FROM usuarios WHERE id = ?", ["old-id"]), null);

  for (const tabela of ["obras", "medicoes", "fotografias", "fila_sincronizacao", "historico_datas_obra"]) {
    const row = await db.getFirstAsync(`SELECT usuario_id FROM ${tabela}`);
    assert.equal(row.usuario_id, "new-id", `Tabela ${tabela} deve apontar para o novo usuario_id`);
  }
});
