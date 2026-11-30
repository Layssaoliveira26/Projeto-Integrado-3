const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const lerComponente = (nome) =>
  fs.readFileSync(
    path.join(__dirname, "../src/components", nome),
    "utf-8",
  );

test("barra da planilha expõe os botões acessíveis e conecta o fluxo de download existente", () => {
  const barra = lerComponente("DownloadSpreadsheetBar.js");
  const home = fs.readFileSync(
    path.join(__dirname, "../src/screens/Home.js"),
    "utf-8",
  );

  assert.ok(home.includes("<DownloadSpreadsheetBar compact />"));
  assert.ok(!home.includes("<BannerModelo"));
  assert.ok(barra.includes('accessibilityLabel="Baixar planilha"'));
  assert.ok(barra.includes("                Baixar planilha"));
  assert.ok(home.includes("styles.linhaTituloComAcoes"));
  assert.ok(home.includes("marginRight: 0"));
  assert.ok(barra.includes("width: moderateScale(144)"));
  assert.ok(barra.includes("height: moderateScale(40)"));
  assert.ok(barra.includes("    gap: moderateScale(8),"));
  assert.ok(barra.includes('alignItems: "flex-start"'));
  assert.ok(
    barra.indexOf('accessibilityLabel="Baixar planilha"') <
      barra.indexOf('accessibilityLabel="Informações sobre a planilha Metria"'),
  );
  assert.ok(barra.includes("onPress={handleDownload}"));
  assert.ok(barra.includes("cores.ciano, cores.verdeAgua, cores.verdeClaro"));
  assert.ok(barra.includes('"downloadModeloPlanilha"'));
  assert.ok(barra.includes("baixarModeloPlanilha({ mostrarAlertas: false })"));
});

test("ícone de informação abre o modal e permite fechá-lo pelo botão, overlay e voltar", () => {
  const barra = lerComponente("DownloadSpreadsheetBar.js");
  const modal = lerComponente("SpreadsheetInfoModal.js");

  assert.ok(
    barra.includes(
      'accessibilityLabel="Informações sobre a planilha Metria"',
    ),
  );
  assert.ok(barra.includes("onPress={() => setInfoVisivel(true)}"));
  assert.ok(barra.includes("visible={infoVisivel}"));
  assert.ok(barra.includes("onClose={() => setInfoVisivel(false)}"));
  assert.ok(modal.includes('onRequestClose={onClose}'));
  assert.ok(modal.includes('import { Info } from "lucide-react-native"'));
  assert.ok(modal.includes("gradienteCores.map"));
  assert.ok(modal.includes('onPress={onClose}'));
  assert.ok(modal.includes('accessibilityLabel="Certo"'));
});
