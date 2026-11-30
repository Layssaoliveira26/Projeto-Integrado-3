import { getDbConnection, initDb } from "../database";

const gerarIdFila = () =>
  `sync_usr_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

const executarEmTransacao = async (db, fn) => {
  if (typeof db.withTransactionAsync === "function") {
    return await db.withTransactionAsync(fn);
  }
  await db.execAsync("BEGIN");
  try {
    const resultado = await fn();
    await db.execAsync("COMMIT");
    return resultado;
  } catch (error) {
    await db.execAsync("ROLLBACK").catch(() => {});
    throw error;
  }
};

const migrarReferenciasUsuario = async (db, idAntigo, idNovo) => {
  const tabelasComUsuarioId = [
    "obras",
    "medicoes",
    "fotografias",
    "fila_sincronizacao",
    "historico_datas_obra",
  ];

  for (const tabela of tabelasComUsuarioId) {
    await db.runAsync(
      `UPDATE ${tabela} SET usuario_id = ? WHERE usuario_id = ?`,
      [idNovo, idAntigo]
    );
  }

  await db.runAsync(
    `UPDATE fila_sincronizacao
     SET registro_id = ?
     WHERE tabela_referencia = 'usuarios' AND registro_id = ?`,
    [idNovo, idAntigo]
  );
};

export const salvarUsuarioLocal = async (usuario, opcoes = {}) => {
  if (!usuario?.id) return null;
  await initDb();
  const db = await getDbConnection();
  const { preservarPendencias = false } = opcoes || {};
  const novoId = String(usuario.id);

  await executarEmTransacao(db, async () => {
    const existente = await db.getFirstAsync(
      "SELECT id, nome, email, foto_local, foto_url FROM usuarios WHERE id = ?",
      [novoId]
    );

    let pendenciaPerfil = null;
    if (preservarPendencias) {
      const rowPendencia = await db
        .getFirstAsync(
          `SELECT payload FROM fila_sincronizacao
           WHERE tabela_referencia = 'usuarios' AND registro_id = ? AND status IN ('pendente', 'erro')
           ORDER BY rowid DESC LIMIT 1`,
          [novoId]
        )
        .catch(() => null);
      if (rowPendencia?.payload) {
        try {
          pendenciaPerfil = JSON.parse(rowPendencia.payload);
        } catch {
          pendenciaPerfil = {};
        }
      }
    }

    const nomeFinal =
      pendenciaPerfil && pendenciaPerfil.nome !== undefined
        ? pendenciaPerfil.nome
        : usuario.nome || existente?.nome || "";

    const fotoUrl =
      usuario.foto_url !== undefined
        ? usuario.foto_url
        : existente?.foto_url || null;

    let fotoLocal =
      usuario.foto_local !== undefined
        ? usuario.foto_local
        : existente?.foto_local || null;

    if (pendenciaPerfil && pendenciaPerfil.foto_local) {
      fotoLocal = pendenciaPerfil.foto_local;
    } else if (
      !pendenciaPerfil &&
      usuario.foto_local === undefined &&
      usuario.foto_url !== undefined &&
      existente?.foto_url !== usuario.foto_url
    ) {
      fotoLocal = null;
    }

    let duplicados = [];
    if (usuario.email) {
      duplicados = await db.getAllAsync(
        "SELECT id FROM usuarios WHERE LOWER(email) = LOWER(?) AND id != ?",
        [String(usuario.email), novoId]
      );

      // Libera a restrição UNIQUE do e-mail antes de garantir o registro novoId
      // para que as FKs permitam migrar as referências sem erro.
      for (const dup of duplicados) {
        const dupId = String(dup.id);
        await db.runAsync("UPDATE usuarios SET email = ? WHERE id = ?", [
          `__migrating__${dupId}__${Date.now()}__${Math.random().toString(36).slice(2)}`,
          dupId,
        ]);
      }
    }

    await db.runAsync(
      `INSERT INTO usuarios (id, nome, email, foto_url, foto_local, updated_at)
       VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(id) DO UPDATE SET
         nome = excluded.nome,
         email = excluded.email,
         foto_url = excluded.foto_url,
         foto_local = excluded.foto_local,
         updated_at = CURRENT_TIMESTAMP`,
      [novoId, nomeFinal, usuario.email || "", fotoUrl, fotoLocal]
    );

    for (const dup of duplicados) {
      const dupId = String(dup.id);
      await migrarReferenciasUsuario(db, dupId, novoId);
      await db.runAsync("DELETE FROM usuarios WHERE id = ?", [dupId]);
    }
  });

  return buscarUsuarioLocal(usuario.id);
};

export const buscarUsuarioLocal = async (id) => {
  await initDb();
  const db = await getDbConnection();
  if (id) {
    return await db.getFirstAsync("SELECT * FROM usuarios WHERE id = ?", [String(id)]);
  }
  return await db.getFirstAsync("SELECT * FROM usuarios ORDER BY updated_at DESC LIMIT 1");
};

export const enfileirarAtualizacaoPerfil = async (usuarioId, payload) => {
  await initDb();
  const db = await getDbConnection();

  await db.runAsync(
    `DELETE FROM fila_sincronizacao
     WHERE tabela_referencia = 'usuarios' AND registro_id = ? AND status IN ('pendente', 'erro')`,
    [String(usuarioId)]
  );

  const id = gerarIdFila();
  await db.runAsync(
    `INSERT INTO fila_sincronizacao (id, tabela_referencia, registro_id, operacao, payload, status, tentativas)
     VALUES (?, 'usuarios', ?, 'update', ?, 'pendente', 0)`,
    [id, String(usuarioId), JSON.stringify(payload)]
  );

  return id;
};

export const listarPendenciasPerfil = async (usuarioId = null) => {
  if (!usuarioId) {
    return [];
  }
  await initDb();
  const db = await getDbConnection();
  return await db.getAllAsync(
    `SELECT * FROM fila_sincronizacao
     WHERE tabela_referencia = 'usuarios' AND registro_id = ? AND status IN ('pendente', 'erro')
     ORDER BY created_at ASC`,
    [String(usuarioId)]
  );
};

export const marcarPendenciaPerfilConcluida = async (id) => {
  await initDb();
  const db = await getDbConnection();
  await db.runAsync(
    `UPDATE fila_sincronizacao SET status = 'sincronizado', ultimo_erro = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [id]
  );
};

export const registrarErroPendenciaPerfil = async (id, mensagemErro) => {
  await initDb();
  const db = await getDbConnection();
  await db.runAsync(
    `UPDATE fila_sincronizacao
     SET status = 'erro', tentativas = COALESCE(tentativas, 0) + 1, ultimo_erro = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [mensagemErro, id]
  );
};

export default {
  salvarUsuarioLocal,
  buscarUsuarioLocal,
  enfileirarAtualizacaoPerfil,
  listarPendenciasPerfil,
  marcarPendenciaPerfilConcluida,
  registrarErroPendenciaPerfil,
};