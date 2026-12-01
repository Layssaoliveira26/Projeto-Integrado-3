# Metria — Palco Interativo de Apresentação

Palco em **16:9 (1920×1080)** com a identidade visual do **Metria** (`DESIGN.md`), exibindo simultaneamente na mesma tela:

1. **Slide atual**
2. **Espelhamento do aplicativo Android** (`scrcpy` ou emulador)
3. **Terminal do backend Express** mostrando as requisições HTTP ao vivo

---

## Como preparar e apresentar

### 1. Subir a API localmente (para ver os logs no terminal)

Com Docker Compose (na raiz do repositório):

```bash
docker compose up -d && docker compose logs -f backend
```

Ou rodando o backend diretamente em modo desenvolvimento:

```bash
cd backend
npm run dev
```

> **Alternativa com a API na nuvem (Render):** se optar por usar a API hospedada no Render, deixe a aba **Logs** do painel do Render aberta em uma janela do navegador para capturá-la no painel do Terminal.

### 2. Apontar o aplicativo para a API local

No arquivo `mobile/.env`, configure `EXPO_PUBLIC_API_URL`:

- **Dispositivo físico (mesma rede Wi-Fi):** `EXPO_PUBLIC_API_URL=http://<IP_DA_MAQUINA>:3000`
- **Emulador Android:** `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`

Em seguida, inicie o Expo:

```bash
cd mobile
npx expo start
```

### 3. Espelhar o celular Android

Conecte o aparelho via USB (ou Wi-Fi ADB) e abra o espelhamento com título identificável:

```bash
scrcpy --window-title "Metria App" --stay-awake
```

### 4. Abrir o palco no navegador (Chrome / Brave)

Sirva o palco localmente:

```bash
npx serve docs/apresentacao -l 4173
```

Abra `http://localhost:4173` no Chrome ou Brave e siga a ordem:

1. Pressione **`F`** para entrar em tela cheia.
2. Pressione **`2`** (ou avance até o Slide 3) para exibir os três painéis.
3. Pressione **`A`** e selecione a janela **`Metria App`** (`scrcpy` ou emulador).
4. Pressione **`T`** e selecione a janela do **terminal do backend** (ou a janela de Logs do Render).

> Você também pode abrir `docs/apresentacao/index.html` diretamente via `file://`, porém navegadores podem exigir `http://localhost` para permitir `getDisplayMedia`.

---

## Ajustar o enquadramento das janelas

Passe o mouse sobre o painel do App ou do Terminal para exibir os botões **Auto-cortar**, **Preencher / Ajustar**, **Resetar** e **Trocar janela**:

- **Roda do mouse:** aproxima ou afasta o zoom (ancorado no ponteiro).
- **Arrastar:** move o enquadramento dentro do painel.
- **Duplo clique:** reseta zoom e posição mantendo o corte atual.
- **Tecla `C`:** executa o auto-corte de bordas pretas nos painéis conectados.

As preferências de zoom, posição e preenchimento são salvas automaticamente em `localStorage`.

### Dicas para preencher melhor cada painel

- **App (`scrcpy` ou emulador):** use `scrcpy --window-title "Metria App" --stay-awake --window-borderless`. Ao conectar o painel do App, as bordas pretas laterais são cortadas automaticamente; se estiver usando o emulador com barra lateral visível, use **Auto-cortar** (`C`) ou dê zoom e arraste.
- **Terminal:** deixe a janela do terminal mais **alta/quadrada** (no modo Demo o painel do terminal é quase quadrado), aumente o tamanho da fonte (`Ctrl` + `+` 2 a 3 vezes) e prefira um tema escuro. Se a barra de título do sistema aparecer, dê um leve zoom e arraste para escondê-la.

---

## Atalhos de teclado

| Tecla | Ação |
| :--- | :--- |
| `→` / `Espaço` / `PageDown` | Próximo slide |
| `←` / `PageUp` | Slide anterior |
| `1` | Modo **Foco** (slide em tela cheia) |
| `2` | Modo **Palco** (slide + app + terminal) |
| `3` | Modo **Demo** (app e terminal grandes + checklist) |
| `F` | Alternar tela cheia (*Fullscreen*) |
| `A` | Conectar / trocar janela do **App** |
| `T` | Conectar / trocar janela do **Terminal** |
| `C` | Auto-cortar bordas pretas dos painéis conectados |
| `D` | Marcar próximo item do checklist da demo |
| `Shift + D` | Desmarcar último item do checklist da demo |

O slide atual, o progresso do checklist e o enquadramento ficam salvos em `localStorage`.
