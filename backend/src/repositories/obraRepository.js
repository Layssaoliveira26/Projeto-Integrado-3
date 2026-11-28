const crypto = require("crypto");
const { query } = require("../config/db");

const criar = async ({ nome, endereco, data_inicio, data_conclusao, descricao, usuarioId }) => {
  const id = crypto.randomUUID();
  const sql = `
    INSERT INTO obras (id, usuario_id, nome, endereco, data_inicio, data_conclusao, descricao)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *;
  `;
  const values = [
    id,
    usuarioId,
    nome,
    endereco,
    data_inicio || null,
    data_conclusao || null,
    descricao || null,
  ];
  const { rows } = await query(sql, values);
  return rows[0];
};

const buscarPorId = async (id, usuarioId) => {
  const sql = `
    SELECT * FROM obras 
    WHERE id = $1 AND usuario_id = $2
  `;
  const { rows } = await query(sql, [id, usuarioId]);
  return rows[0] || null;
};

const listarPorUsuario = async (usuarioId, incluirArquivadas = false, incluirEncerradas = false) => {
  let sql = `
    SELECT * FROM obras 
    WHERE usuario_id = $1
  `;
  const values = [usuarioId];

  if (!incluirArquivadas && !incluirEncerradas) {
    sql += ` AND status = 'ativa'`;
  } else if (incluirArquivadas && !incluirEncerradas) {
    sql += ` AND status = 'arquivada'`;
  } else if (!incluirArquivadas && incluirEncerradas) {
    sql += ` AND status = 'encerrada'`;
  } else {
    sql += ` AND status IN ('arquivada', 'encerrada')`;
  }
  
  sql += ` ORDER BY created_at DESC`;

  const { rows } = await query(sql, values);
  return rows;
};

const atualizar = async (id, usuarioId, { nome, endereco, data_inicio, data_conclusao, descricao }) => {
  const sql = `
    UPDATE obras 
    SET nome = $1, endereco = $2, data_inicio = $3, data_conclusao = $4, descricao = $5, updated_at = CURRENT_TIMESTAMP
    WHERE id = $6 AND usuario_id = $7
    RETURNING *;
  `;
  const values = [
    nome,
    endereco,
    data_inicio || null,
    data_conclusao || null,
    descricao || null,
    id,
    usuarioId,
  ];
  const { rows } = await query(sql, values);
  return rows[0] || null;
};

const deletar = async (id, usuarioId) => {
  const sql = `
    DELETE FROM obras 
    WHERE id = $1 AND usuario_id = $2
    RETURNING *;
  `;
  const { rows } = await query(sql, [id, usuarioId]);
  return rows[0] || null;
};

const mudarStatus = async (id, usuarioId, status) => {
  const sql = `
    UPDATE obras 
    SET status = $1::varchar(20),
        data_arquivamento = CASE WHEN $1::varchar(20) = 'arquivada' THEN CURRENT_TIMESTAMP ELSE data_arquivamento END,
        data_encerramento = CASE WHEN $1::varchar(20) = 'encerrada' THEN CURRENT_TIMESTAMP ELSE data_encerramento END,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $2 AND usuario_id = $3
    RETURNING *;
  `;
  const values = [status, id, usuarioId];
  const { rows } = await query(sql, values);
  return rows[0] || null;
};

module.exports = {
  criar,
  buscarPorId,
  listarPorUsuario,
  atualizar,
  deletar,
  mudarStatus
};
