const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

// Carrega o .env da raiz primeiro para que tenha prioridade sobre o .env local do backend
dotenv.config({ path: path.resolve(__dirname, "../../.env"), quiet: true });
dotenv.config({ path: path.resolve(__dirname, "../.env"), quiet: true });
dotenv.config({ quiet: true });

const express = require("express");
const cors = require("cors");
const db = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const obraRoutes = require("./routes/obraRoutes");
const syncRoutes = require("./routes/syncRoutes");
const estruturaRoutes = require("./routes/estruturaRoutes");
const medicaoRoutes = require("./routes/medicaoRoutes");
const cicloRoutes = require("./routes/cicloRoutes");
const { executarMigrations } = require("./database/migrate");

const app = express();

app.use(cors());
app.use(express.json({ limit: "25mb" }));

if (process.env.NODE_ENV !== "test") {
  app.use((req, res, next) => {
    const inicio = Date.now();
    res.on("finish", () => {
      const ms = Date.now() - inicio;
      const hora = new Date().toLocaleTimeString("pt-BR", { hour12: false });
      const corStatus =
        res.statusCode >= 500
          ? "\x1b[31m"
          : res.statusCode >= 400
            ? "\x1b[33m"
            : "\x1b[32m";
      console.log(
        `\x1b[90m[${hora}]\x1b[0m \x1b[36m${req.method.padEnd(6)}\x1b[0m ${req.originalUrl} -> ${corStatus}${res.statusCode}\x1b[0m \x1b[90m(${ms}ms)\x1b[0m`
      );
    });
    next();
  });
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/health/db", async (_req, res) => {
  try {
    const { rows } = await db.query(
      "SELECT current_database() AS database, current_setting('server_version') AS postgres_version"
    );
    res.json({
      status: "ok",
      database: rows[0]?.database,
      postgres_version: rows[0]?.postgres_version,
      neon_branch: process.env.NEON_BRANCH || null,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Falha ao conectar ao PostgreSQL em /health/db:", err.message);
    res.status(503).json({
      status: "error",
      erro: "Falha ao conectar ao PostgreSQL.",
    });
  }
});

// Rota pública para download do modelo padrão de planilha orçamentária
app.get(
  ["/obras/modelo-planilha", "/obras/modelo-planilha/planilha_metria.xlsx", "/obras/modelo-planilha/planilha_padrao.xlsx", "/planilha-padrao", "/planilha_metria.xlsx", "/planilha_padrao.xlsx"],
  (req, res) => {
    let caminhoArquivo = path.resolve(__dirname, "../assets/planilha_metria.xlsx");
    if (!fs.existsSync(caminhoArquivo)) {
      caminhoArquivo = path.resolve(__dirname, "../../mobile/assets/planilha_metria.xlsx");
    }
    if (!fs.existsSync(caminhoArquivo)) {
      return res.status(404).json({ mensagem: "Modelo de planilha não encontrado." });
    }
    res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    return res.download(caminhoArquivo, "planilha_metria.xlsx");
  }
);

app.use("/auth", authRoutes);
app.use("/sync", syncRoutes);
app.use("/obras/estrutura", estruturaRoutes);
app.use("/medicoes", medicaoRoutes);
app.use("/obras", obraRoutes);
app.use("/ciclos", cicloRoutes);

app.use((err, _req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ erro: "JSON malformado.", mensagem: "JSON malformado." });
  }
  return next(err);
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  executarMigrations()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Servidor rodando na porta ${PORT}`);
      });
    })
    .catch((error) => {
      console.error("Erro ao aplicar schema/migrations do banco:", error);
      process.exit(1);
    });
}

module.exports = app;