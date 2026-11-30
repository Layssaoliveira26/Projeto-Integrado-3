const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const lerArquivo = (caminho) =>
  fs.readFileSync(path.join(__dirname, caminho), "utf-8");

test("logo flutua suavemente apenas nas telas de login e cadastro", () => {
  const logo = lerArquivo("../src/components/Logo.js");
  const login = lerArquivo("../src/screens/Login.js");
  const cadastro = lerArquivo("../src/screens/Register.js");
  const header = lerArquivo("../src/components/HomeHeader.js");

  assert.ok(logo.includes("Animated.loop"));
  assert.ok(logo.includes("Easing.inOut(Easing.sin)"));
  assert.ok(logo.includes("toValue: -6"));
  assert.ok(login.includes("<Logo flutuar />"));
  assert.ok(cadastro.includes("<Logo flutuar />"));
  assert.ok(header.includes("<Logo"));
  assert.ok(!header.includes("flutuar"));
});
