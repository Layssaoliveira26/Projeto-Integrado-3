export function calcularTempoLeituraModal(titulo = "", mensagem = "") {
  const textoNormalizado = `${titulo ?? ""} ${mensagem ?? ""}`
    .replace(/\s+/g, " ")
    .trim();
  const totalCaracteres = textoNormalizado.length;

  return Math.min(3200, Math.max(1400, Math.round(900 + totalCaracteres * 32)));
}

export default calcularTempoLeituraModal;
