// Configuração e gerenciamento centralizado do pool de conexões com o PostgreSQL (Local / Neon)
const path = require("path");
const dotenv = require("dotenv");
const { Pool } = require("pg");

// Carrega o .env da raiz primeiro para que tenha prioridade sobre o .env local do backend
dotenv.config({ path: path.resolve(__dirname, "../../../.env"), quiet: true });
dotenv.config({ path: path.resolve(__dirname, "../../.env"), quiet: true });
dotenv.config({ quiet: true });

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

function criarPoolConfig(url) {
  return {
    connectionString: normalizarConnectionString(url),
    max: Number(process.env.DB_POOL_MAX) || 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  };
}

const connectionStringPrincipal =
  process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED;

const pool = new Pool(criarPoolConfig(connectionStringPrincipal));

function obterPoolMigracao() {
  const urlUnpooled = process.env.DATABASE_URL_UNPOOLED;
  if (urlUnpooled && urlUnpooled !== process.env.DATABASE_URL) {
    const migrationPool = new Pool({
      ...criarPoolConfig(urlUnpooled),
      max: 2,
    });
    return {
      pool: migrationPool,
      fechar: () => migrationPool.end(),
    };
  }
  return {
    pool,
    fechar: async () => {},
  };
}

pool.on("error", (err) => {
  console.error("Erro inesperado no cliente do PostgreSQL:", err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
  normalizarConnectionString,
  obterPoolMigracao,
};
