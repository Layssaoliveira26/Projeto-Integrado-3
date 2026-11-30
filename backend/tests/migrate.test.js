const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

test("obterPoolMigracao utiliza DATABASE_URL_UNPOOLED quando configurada", () => {
  const urlAnterior = process.env.DATABASE_URL;
  const unpooledAnterior = process.env.DATABASE_URL_UNPOOLED;

  try {
    process.env.DATABASE_URL = "postgresql://user:pass@ep-pooler.neon.tech/db?sslmode=require";
    process.env.DATABASE_URL_UNPOOLED = "postgresql://user:pass@ep-direct.neon.tech/db?sslmode=require";

    const dbPath = path.resolve(__dirname, "../src/config/db.js");
    delete require.cache[dbPath];
    const db = require(dbPath);

    const { pool, fechar } = db.obterPoolMigracao();
    assert.notEqual(pool, db.pool);
    assert.match(pool.options.connectionString, /ep-direct\.neon\.tech/);
    assert.match(pool.options.connectionString, /sslmode=verify-full/);
    return fechar();
  } finally {
    process.env.DATABASE_URL = urlAnterior;
    process.env.DATABASE_URL_UNPOOLED = unpooledAnterior;
  }
});

test("executarMigrations rastreia migrations aplicadas em schema_migrations e ignora já aplicadas", async () => {
  const dbPath = path.resolve(__dirname, "../src/config/db.js");
  const migratePath = path.resolve(__dirname, "../src/database/migrate.js");
  delete require.cache[migratePath];

  const queriesExecutadas = [];
  let fechouPool = false;

  const mockClient = {
    async query(sql, params) {
      queriesExecutadas.push({ sql, params });
      return { rows: [] };
    },
    release() {},
  };

  const mockPool = {
    async query(sql) {
      queriesExecutadas.push({ sql });
      if (sql.includes("SELECT nome FROM schema_migrations")) {
        return { rows: [{ nome: "002_encerrar_obra.sql" }] };
      }
      return { rows: [] };
    },
    async connect() {
      return mockClient;
    },
  };

  const originalDbCache = require.cache[dbPath];
  require.cache[dbPath] = {
    id: dbPath,
    filename: dbPath,
    loaded: true,
    exports: {
      query: mockPool.query,
      pool: mockPool,
      obterPoolMigracao: () => ({
        pool: mockPool,
        fechar: async () => {
          fechouPool = true;
        },
      }),
    },
  };

  try {
    const { executarMigrations } = require(migratePath);
    await executarMigrations();

    assert.equal(fechouPool, true);
    assert.ok(
      queriesExecutadas.some((q) => q.sql.includes("CREATE TABLE IF NOT EXISTS schema_migrations"))
    );
    assert.equal(
      queriesExecutadas.some((q) => q.sql.includes("INSERT INTO schema_migrations")),
      false,
      "Migration já registrada não deve ser reaplicada"
    );
  } finally {
    delete require.cache[migratePath];
    if (originalDbCache) {
      require.cache[dbPath] = originalDbCache;
    } else {
      delete require.cache[dbPath];
    }
  }
});
