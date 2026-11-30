const fs = require("fs");
const path = require("path");
const { obterPoolMigracao } = require("../config/db");

async function executarMigrations() {
  const schemaPath = path.join(__dirname, "schema.sql");
  const migrationsDir = path.join(__dirname, "migrations");
  const { pool: migrationPool, fechar } = obterPoolMigracao();

  try {
    // O schema usa CREATE IF NOT EXISTS, portanto pode ser reaplicado
    // com segurança em bancos novos e existentes.
    await migrationPool.query(fs.readFileSync(schemaPath, "utf8"));

    await migrationPool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        nome VARCHAR(255) PRIMARY KEY,
        aplicada_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const { rows: jaAplicadas } = await migrationPool.query(
      "SELECT nome FROM schema_migrations"
    );
    const aplicadas = new Set(jaAplicadas.map((r) => r.nome));

    const migrations = fs
      .readdirSync(migrationsDir)
      .filter((arquivo) => arquivo.endsWith(".sql"))
      .sort();

    for (const migration of migrations) {
      if (aplicadas.has(migration)) {
        continue;
      }

      const migrationPath = path.join(migrationsDir, migration);
      const sql = fs.readFileSync(migrationPath, "utf8");
      const client = await migrationPool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query(
          "INSERT INTO schema_migrations (nome) VALUES ($1) ON CONFLICT (nome) DO NOTHING",
          [migration]
        );
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }
  } finally {
    await fechar();
  }
}

module.exports = { executarMigrations };
