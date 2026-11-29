// Configuração e gerenciamento centralizado do pool de conexões com o PostgreSQL (Local / Neon)
const path = require("path");
const dotenv = require("dotenv");
const { Pool } = require("pg");

dotenv.config({ quiet: true });
dotenv.config({ path: path.resolve(__dirname, "../../../.env"), quiet: true });

function normalizarConnectionString(url) {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    const isNeon = parsed.hostname.endsWith(".neon.tech");
    if (isNeon && parsed.searchParams.get("sslmode") === "require") {
      parsed.searchParams.set("sslmode", "verify-full");
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

const pool = new Pool({
  connectionString: normalizarConnectionString(process.env.DATABASE_URL),
  max: Number(process.env.DB_POOL_MAX) || 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
});

pool.on("error", (err) => {
  console.error("Erro inesperado no cliente do PostgreSQL:", err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
  normalizarConnectionString,
};
