const fs = require("fs");
const path = require("path");
const { pool } = require("../config/db");

async function executarMigrations() {
  const schemaPath = path.join(__dirname, "schema.sql");
  const migrationsDir = path.join(__dirname, "migrations");

  // O schema usa CREATE IF NOT EXISTS, portanto pode ser reaplicado
  // com segurança em bancos novos e existentes.
  await pool.query(fs.readFileSync(schemaPath, "utf8"));

  const migrations = fs
    .readdirSync(migrationsDir)
    .filter((arquivo) => arquivo.endsWith(".sql"))
    .sort();

  for (const migration of migrations) {
    const migrationPath = path.join(migrationsDir, migration);
    await pool.query(fs.readFileSync(migrationPath, "utf8"));
  }
}

module.exports = { executarMigrations };
