## Identificação da Equipe

**Disciplina:** Programação para Dispositivos Móveis  
**Período:** 2026.2  
**Projeto:** Sistema de Registro e Acompanhamento de Medições em Construções Civis  
**Equipe:** Metria

| Nome completo | Matrícula | Turma | Turno | GitHub |
| :--- | :--- | :--- | :--- | :--- |
| Cícero Higor de Medeiros Carnaúba | 574228 | T02A | Noite | [@cicerocarnauba](https://github.com/cicerocarnauba) |
| Emilly Wictoria Pinheiro Ferreira | 567253 | T02A | Noite | [@Emilly-Pinheiro](https://github.com/Emilly-Pinheiro) |
| Gabriel Ribeiro de Sousa | 567908 | T01A | Tarde | [@gabrielrbsousa](https://github.com/gabrielrbsousa) |
| Kawan Torres Lopes | 563869 | T01A | Tarde | [@kawantorres](https://github.com/kawantorres) |
| Layssa da Silva de Oliveira | 564923 | T02A | Noite | [@Layssaoliveira26](https://github.com/Layssaoliveira26) |
| Mel Barbosa Mello | 571597 | T02A | Noite | [@abebuh21](https://github.com/abebuh21) |

### Descrição do projeto

Na engenharia civil e na fiscalização de obras públicas e privadas, o levantamento de quantitativos executados em campo ainda é frequentemente feito em pranchetas de papel ou planilhas avulsas, com posterior redigitação no escritório. Esse processo gera erros de cálculo acumulado, perda de vínculo entre serviços medidos e evidências fotográficas, atrasos na liberação de boletins de medição e baixa rastreabilidade sobre prorrogações de prazo.

O público-alvo da solução é composto por engenheiros civis, fiscais de obras, mestres de obras e gestores de contratos que atuam diretamente em canteiros de obras (inclusive em locais com conectividade instável ou inexistente).

O objetivo principal do sistema é digitalizar de ponta a ponta o ciclo de medição física e financeira de obras, integrando o aplicativo móvel a uma API REST com persistência relacional e suporte a operação *offline-first*. Entre as funcionalidades implementadas estão:

- Cadastro, autenticação JWT e edição de perfil do responsável técnico;
- Gerenciamento completo do ciclo de vida de obras (cadastro com foto de capa, listagem com busca e filtros avançados, visualização detalhada, edição cadastral com histórico de prorrogações de conclusão, arquivamento, reativação, encerramento e exclusão);
- Download de planilha-modelo e importação de planilhas orçamentárias (`.xlsx`), estruturando automaticamente etapas e serviços (SINAPI/SEINFRA/próprios);
- Registro de medições por ciclo com cálculo automático de quantidades acumuladas, saldo remanescente, valores financeiros e percentual ponderado de execução;
- Abertura sequencial e encerramento imutável de ciclos de medição, com consulta histórica por ciclo;
- Captura e galeria de fotografias georreferenciadas (GPS + endereço por extenso) vinculadas à obra, ao ciclo e ao serviço;
- Pré-visualização e exportação da planilha final de medição (`.xlsx`) e do relatório fotográfico técnico em PDF.

**Caso de uso concreto:** Uma engenheira fiscal responsável pela *Reforma da Escola Municipal São José* cadastra a obra no aplicativo informando endereço e datas previstas (`POST /obras`) e importa a planilha orçamentária `.xlsx` com as etapas de *Fundação*, *Alvenaria* e *Cobertura*. Durante a vistoria semanal no canteiro, ela acessa a etapa *Alvenaria*, seleciona o serviço `ALV-01 (Alvenaria de vedação em blocos cerâmicos - 200 m²)`, registra a execução de `80 m²` no Ciclo 1 e fotografa a parede levantada com coordenadas GPS registradas automaticamente. O sistema calcula imediatamente `40%` de execução no serviço, atualiza o saldo para `120 m²` e recalcula o avanço financeiro da obra. Ao fim do mês, ela encerra o Ciclo 1 (tornando-o imutável para auditoria), abre automaticamente o Ciclo 2 e exporta pelo próprio celular o Boletim de Medição em `.xlsx` e o Relatório Fotográfico em `.pdf` para prestação de contas.

### API REST

**Tecnologias:** JavaScript (Node.js), framework Express 5, banco de dados relacional PostgreSQL 16 (driver `pg`), autenticação stateless com JSON Web Token (`jsonwebtoken`) e hash de senhas com `bcryptjs`, aritmética financeira de alta precisão com `decimal.js`, manipulação de planilhas com SheetJS (`xlsx`), suíte de testes automatizados com `node:test` e containerização com Docker e Docker Compose (incluindo Adminer para inspeção do banco).

**Execução com Docker Compose**

Na raiz do repositório, copie o arquivo de exemplo, gere uma chave e preencha `JWT_SECRET` no `.env`. O Compose usa `DB_USER`, `DB_PASSWORD` e `DB_NAME` para criar o banco local e montar a URL de conexão. Para usar esse banco, deixe `DATABASE_URL` comentada no arquivo da raiz.

```bash
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Depois de preencher `JWT_SECRET`, inicie os serviços.

```bash
docker compose up --build -d
```

A API fica em `http://localhost:3000` e o Adminer em `http://localhost:8080`. Consulte `GET /health` para verificar o servidor e `GET /health/db` para verificar a conexão com o PostgreSQL. A imagem do backend usa Node.js 20.

**Execução sem Docker**

Tenha o PostgreSQL em execução e crie previamente o banco e o usuário. Para o ambiente de desenvolvimento e os testes, use Node.js 24.11.1, versão validada com o projeto.

```bash
cd backend
cp .env.example .env
npm ci
```

Ajuste `DATABASE_URL` em `backend/.env` (exemplo local: `postgresql://pies3_user:pies3_pass@localhost:5432/pies3_db`) e preencha `JWT_SECRET`. A porta padrão é `3000`. Variáveis já exportadas no ambiente têm prioridade. Entre os arquivos, o `.env` da raiz é carregado antes de `backend/.env`.

Em `backend/`, use `npm run dev` para iniciar a API e `npm test` para executar os testes.

**Configuração na nuvem**

O app nativo aponta para a API do Render configurada em [`mobile/app.json`](./mobile/app.json). Para executar a API com Neon, configure `DATABASE_URL` com a conexão PostgreSQL da aplicação e, opcionalmente, `DATABASE_URL_UNPOOLED` com a conexão direta para as migrações. Defina `JWT_SECRET` no ambiente do servidor. `NEON_BRANCH` é opcional e pode identificar o ambiente consultado no diagnóstico do banco.

**Entidades e relações**

![Diagrama das entidades principais](./docs/diagrama-relacional.svg)

- **Usuários e obras.** Cada obra pertence a um usuário (`usuario_id`) e contém nome, endereço, datas, orçamento e status. O histórico de prorrogações guarda as datas anterior e nova, o motivo e o autor.
- **Planilhas, etapas e serviços.** A planilha-base guarda o nome do arquivo e o status de validação. A estrutura importada associa etapas e serviços à obra. Uma etapa pode ter uma etapa pai. Cada serviço tem código único por obra, unidade, quantidade orçada e preço.
- **Ciclos e medições.** Cada ciclo tem número único por obra, status e datas de abertura e encerramento. Cada par ciclo–serviço admite uma medição, que registra o autor, as quantidades, o saldo e os valores calculados.
- **Fotografias e relatórios.** Uma fotografia registra obra, ciclo, autor, data de captura, coordenadas quando disponíveis e serviço opcional. O PostgreSQL também tem a tabela auxiliar `fotos_medicao`, vinculada à medição. O app gera o relatório fotográfico em PDF e registra seu histórico por obra e ciclo no SQLite.
- **Sincronização.** `registros_excluidos_sync` guarda referências a exclusões no PostgreSQL. `fila_sincronizacao` e `sync_meta` registram operações pendentes e metadados de sincronização no SQLite.

O diagrama representa o modelo principal do servidor. Consulte os schemas completos de [PostgreSQL](./backend/src/database/schema.sql) e [SQLite](./mobile/src/database/migrations/001_schema_inicial.sql).

**Endpoints:**

Envie `Authorization: Bearer <token>` nas rotas autenticadas e `Content-Type: application/json` quando houver corpo JSON. As rotas de saúde, cadastro, login e download do modelo são públicas.

| Rota | Método | Entrada e retorno |
| :--- | :--- | :--- |
| `/health` | `GET` | Identifica se a API está no ar. Retorna `status` e `timestamp` (`200`). |
| `/health/db` | `GET` | Verifica a conexão com o PostgreSQL (`200` ou `503`). |
| `/auth/register` | `POST` | Recebe `nome`, `email` e `senha`. Retorna `usuario` e `token` (`201`). |
| `/auth/login` | `POST` | Recebe `email` e `senha`. Retorna `usuario` e `token` (`200`). |
| `/auth/me` | `GET` | Retorna o perfil no campo `usuario` (`200`). |
| `/auth/perfil` ou `/auth/me` | `PUT` / `PATCH` | Recebe `nome`, `email`, `foto_url` ou os campos `senha_atual` e `nova_senha`. Retorna `usuario` e um novo `token` (`200`). |
| `/obras` | `GET` | Lista as obras do usuário. Aceita `incluirArquivadas=true` e `incluirEncerradas=true` (`200`). |
| `/obras` | `POST` | Recebe nome, endereço e demais dados da obra. Retorna a obra cadastrada (`201`). |
| `/obras/:id` | `GET` | Retorna os dados cadastrais da obra (`200`). |
| `/obras/:id` | `PUT` | Recebe os dados a atualizar. Retorna a obra atualizada e registra histórico quando o prazo muda (`200`). |
| `/obras/:id/arquivar` | `PATCH` | Arquiva uma obra ativa e retorna `mensagem` e `obra` (`200`). |
| `/obras/:id/desarquivar` | `PATCH` | Reativa uma obra arquivada e retorna `mensagem` e `obra` (`200`). |
| `/obras/:id/encerrar` | `PATCH` | Encerra a obra e fecha seus ciclos abertos. Retorna `mensagem` e `obra` (`200`). |
| `/obras/:id` | `DELETE` | Exclui a obra e seus registros dependentes, registra a exclusão para sincronização e retorna `mensagem` e `obra` (`200`). |
| `/obras/modelo-planilha` | `GET` | Baixa o modelo `planilha_metria.xlsx` (`200`). O app também usa `/obras/modelo-planilha/planilha_metria.xlsx`. |
| `/obras/:id/planilha-base` | `POST` | Recebe `nome_arquivo` e `etapas` com serviços em JSON. Garante o Ciclo 1 e retorna um resumo da importação (`201`). |
| `/obras/:id/planilha-base` | `GET` | Retorna metadados da planilha e orçamento total da obra. O campo `planilha` é `null` antes da importação (`200`). |
| `/obras/estrutura/:obra_id` | `GET` | Retorna etapas, serviços, ciclo e progresso ponderado. Aceita `ciclo_id` para consultar um ciclo específico (`200`). |
| `/obras/:id/planilha-final` | `GET` | Retorna dados consolidados da planilha final em JSON. Aceita `ciclo_id` (`200`). |
| `/obras/:id/planilha-final/download` | `GET` | Baixa a planilha final em XLSX. Aceita `ciclo_id` (`200`). |
| `/obras/:id/historico-conclusao` | `GET` | Retorna o histórico de alterações do prazo (`200`). |
| `/obras/:id/historico-conclusao` | `POST` | Recebe `data_anterior`, `data_conclusao` e `motivo`. Retorna o registro criado (`201`). |
| `/medicoes` | `POST` | Recebe `ciclo_id`, `servico_id` e `quantidade_medida_periodo`. Registra ou atualiza a medição e retorna valores calculados e progresso (`201`). |
| `/medicoes/ciclo/:ciclo_id` | `GET` | Retorna `ciclo`, `total_itens` e `medicoes` (`200`). |
| `/medicoes/servico/:servico_id/ciclo/:ciclo_id` | `GET` | Retorna orçamento, acumulados, saldo e medição atual do serviço no ciclo (`200`). |
| `/ciclos/obra/:obra_id` | `GET` | Lista os ciclos da obra em ordem cronológica (`200`). |
| `/ciclos/:id/detalhes` | `GET` | Retorna dados do ciclo, progresso atribuído e serviços (`200`). |
| `/ciclos/:id/encerrar` | `POST` | Fecha o ciclo atual e retorna `cicloEncerrado` e `novoCiclo` (`200`). |
| `/sync/push` | `POST` | Recebe lotes em `itens` ou `operacoes`. Retorna `sincronizados`, `falhas` e `timestamp` (`200`). |
| `/sync/pull` | `GET` | Retorna dados completos ou incrementais com `since`, além do `timestamp` para a próxima consulta (`200`). |
| `/sync/fotos/:id/arquivo` | `POST` | Recebe `base64` ou `arquivo_base64` para salvar o arquivo da fotografia (`200`). |
| `/sync/fotos/:id/arquivo` | `GET` | Retorna o conteúdo da fotografia em Base64 dentro de JSON (`200`). |

**Exemplo de cadastro de obra**

Corpo de `POST /obras` com autenticação.

```json
{
  "nome": "Reforma da Escola Municipal São José",
  "endereco": "Rua José de Alencar, 450 - Centro, Quixadá/CE",
  "data_inicio": "01/09/2026",
  "data_conclusao": "15/12/2026",
  "descricao": "Reforma de salas de aula, revisão elétrica e pintura geral."
}
```

Exemplo de resposta `201 Created` com os campos principais.

```json
{
  "id": "8f14e45f-ceea-467f-9a28-7b388c9910e2",
  "usuario_id": "3d6f0a12-91b8-4c55-82c0-0f77b2194a11",
  "nome": "Reforma da Escola Municipal São José",
  "endereco": "Rua José de Alencar, 450 - Centro, Quixadá/CE",
  "data_inicio": "2026-09-01",
  "data_conclusao": "2026-12-15",
  "descricao": "Reforma de salas de aula, revisão elétrica e pintura geral.",
  "orcamento_total": "0.00",
  "status": "ativa",
  "sync_status": "synced",
  "version": 1
}
```

**Exemplos para testar a API**

Use um usuário de teste e substitua `<TOKEN>`, `<OBRA_ID>` e os demais identificadores pelos valores retornados pela API.

```bash
API=http://localhost:3000

# Login. A resposta contém usuario e token.
curl -sS "$API/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"fiscal@example.org","senha":"<SENHA_DE_TESTE>"}'

# Consulta. A resposta contém os dados da obra.
curl -sS "$API/obras/<OBRA_ID>" -H 'Authorization: Bearer <TOKEN>'

# Atualização. A resposta contém os dados atualizados.
curl -sS -X PUT "$API/obras/<OBRA_ID>" \
  -H 'Authorization: Bearer <TOKEN>' -H 'Content-Type: application/json' \
  -d '{"nome":"Reforma da Escola Municipal São José - Fase 1"}'

# Arquivamento. A resposta contém mensagem e obra com status arquivada.
curl -sS -X PATCH "$API/obras/<OBRA_ID>/arquivar" \
  -H 'Authorization: Bearer <TOKEN>'

# Exclusão de uma obra de teste. A resposta contém mensagem e obra.
curl -sS -X DELETE "$API/obras/<OUTRA_OBRA_ATIVA_DE_TESTE_ID>" \
  -H 'Authorization: Bearer <TOKEN>'
```

O arquivo [`backend/api.http`](./backend/api.http) tem exemplos adicionais de cadastro, importação de planilha, lançamento de medições e validações. Use IDs de recursos pertencentes ao usuário autenticado.

**Validações:**
- *Autenticação e autorização:* Validação de formato de e-mail, unicidade de cadastro (`409` / `400`), confirmação de senha atual para troca de credenciais, verificação de assinatura/expiração do token JWT (`401`) e isolamento estrito por `usuario_id` em todas as consultas e mutações para impedir acesso cruzado entre contas (`403` / `404`).
- *Obras e datas:* Obrigatoriedade de `nome` e `endereco`, validação real de calendário (dias por mês e anos bissextos nos formatos `DD/MM/AAAA` e `AAAA-MM-DD`), bloqueio de `data_conclusao < data_inicio` (`400`) e proteção de obras arquivadas ou encerradas contra edições indevidas (`400`).
- *Planilhas, medições e ciclos:* Verificação de colunas obrigatórias da planilha-base, impedimento de reimportação quando já há medições lançadas, validação de não negatividade e de teto `100%` da quantidade orçada, exigência de valores inteiros para unidades discretas (`un`, `und`, `pç`, `cj`, `vb`, `gl`) e imutabilidade de ciclos com status `encerrado`.
- *Exemplo de erro de validação (`400`):* Algumas rotas retornam apenas `mensagem` ou `erro`.
  ```json
  {
    "erro": "A data de conclusão não pode ser anterior à data de início.",
    "mensagem": "A data de conclusão não pode ser anterior à data de início."
  }
  ```

**Persistência.** Ao iniciar, a API aplica o [schema PostgreSQL](./backend/src/database/schema.sql) e as [migrações](./backend/src/database/migrations/). Com Docker, o banco local fica no volume `pies3_db_data`. No celular, o SQLite mantém dados para consulta e operações offline. Ao reconectar, o app envia as alterações pendentes e atualiza a base local com os dados do servidor.

### Aplicação mobile

**Protótipo:** [Figma](https://www.figma.com/design/oUi0UBlwBdxAAsCJ5W0Jhh/PIES-III?node-id=20-37)

**Tecnologias e Organização do Código:**
- Desenvolvido em React Native (0.88) + Expo (SDK 58) com navegação via `@react-navigation/native-stack`.
- Arquitetura em camadas dentro de [`mobile/src/`](./mobile/src):

```text
mobile/
└── src/
    ├── components/     # +30 componentes visuais reutilizáveis (cards, filtros, cabeçalhos, modais e banner de conectividade)
    ├── constants/      # Mensagens padronizadas de confirmação e feedback
    ├── context/        # Gerenciamento de sessão (AuthContext), sincronização (SyncContext) e rolagem
    ├── database/       # Configuração do SQLite local (expo-sqlite)
    │   └── migrations/ # Script de criação do schema local (001_schema_inicial.sql)
    ├── hooks/          # Hooks customizados (useSync, useFeedbackAcao)
    ├── navigation/     # Pilha de rotas do aplicativo (AppNavigator.js)
    ├── repositories/   # Repositórios SQLite (obras, ciclos, medições, fotografias, relatórios e fila de sync)
    ├── screens/        # Telas do app (Login, Register, Home, NovaObra, EditarObra, DadosProjetoScreen,
    │                   # ImportarPlanilhaScreen, AcompanhamentoObraScreen, Medicao, DetalhesCicloScreen,
    │                   # CapturaFotoScreen, PreviaPlanilhaScreen, PreviaRelatorioFotograficoScreen,
    │                   # PerfilScreen, ObrasArquivadas e ObrasEncerradas)
    ├── services/       # Consumo HTTP JSON da API REST (api.js, authService.js, medicaoService.js,
    │                   # cicloService.js, planilhaFinalService.js, relatorioFotograficoService.js, storage.js)
    ├── styles/         # Sistema de design responsivo (theme.js) e estilos compartilhados de modais
    ├── sync/           # Motor de sincronização offline-first (syncManager.js) via NetInfo
    └── utils/          # Validações, formatadores, parsers de planilha, cálculos locais, GPS e responsividade
```

**Instalação e execução do aplicativo**

Use Node.js 24.11.1, versão validada nos testes do projeto.

```bash
cd mobile
npm ci
npx expo start
```

Pressione `a` para o emulador Android ou escaneie o QR Code com uma versão compatível do Expo Go. Para rodar a suíte automatizada, execute `npm test` em `mobile/`.

**Conectar o aplicativo nativo a uma API local**

Suba a API e o PostgreSQL conforme a seção anterior. Em `mobile/`, copie o exemplo com `cp .env.example .env`, defina `EXPO_PUBLIC_API_URL` e reinicie o Expo.

- **Emulador Android:** `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`.
- **Dispositivo físico:** use o IP da máquina na rede local, por exemplo `EXPO_PUBLIC_API_URL=http://192.168.0.10:3000`. O aparelho precisa conseguir acessar esse endereço.

No app nativo, `EXPO_PUBLIC_API_URL` tem prioridade. Sem essa variável, o app usa a URL do Render definida em [`mobile/app.json`](./mobile/app.json). A detecção do host do Expo e os endereços locais de reserva são usados quando essas configurações estão ausentes. No modo Web, o cliente usa o host da página com porta `3000`. Para a demonstração de câmera, localização e armazenamento offline, use um dispositivo Android ou iOS.

**Perfis de build Android**

O [`mobile/eas.json`](./mobile/eas.json) configura o perfil `preview` para distribuição interna em APK e o perfil `production` para gerar AAB. O APK de demonstração deve ser gerado com a URL da API que o dispositivo usará.

### Organização Git

- **`main`:** mantém a versão estável e validada para entrega e apresentação da disciplina.
- **`develop`:** branch de integração contínua onde todas as funcionalidades, correções e refatorações revisadas via Pull Request são reunidas e testadas em conjunto antes de irem para a `main`.
- **`feature/*`** *(além de `fix/*` e `refactor/*`)*: branches isoladas por funcionalidade ou história de usuário — como `feature/autenticacao`, `feature/mobile-autenticacao-cadastro`, `feature/backend-obras`, `feature/importacao-planilha`, `feature/tela-medicao-obra`, `feature/US20-US21-US29-ciclos-medicao`, `feature/US22-geracao-planilha-final`, `feature/US27-relatorio-fotografico`, `feature/tela-perfil` e `feature/sincronizacao-de-dados`.

**Histórico de pull requests**

Os links abaixo mostram os principais marcos já integrados. O [histórico completo de PRs mesclados](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pulls?q=is%3Apr+is%3Amerged) registra as demais mudanças.

- **Base do backend e autenticação.** [#3](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/3), [#4](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/4), [#9](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/9), [#10](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/10), [#11](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/11).
- **Fluxo de obras, importação de orçamento e edição.** [#15](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/15), [#18](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/18), [#21](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/21), [#23](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/23), [#25](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/25), [#28](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/28).
- **Planilha final, fotografias e relatório em PDF.** [#34](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/34), [#35](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/35), [#36](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/36), [#37](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/37), [#40](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/40), [#44](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/44), [#53](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/53), [#61](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/61).
- **Operação offline e integração REST.** [#39](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/39), [#54](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/54), [#57](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/57), [#58](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/58).
- **Documentação e infraestrutura para a entrega.** [#59](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/59), [#69](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/69).
- **Ajustes finais e integração na versão estável.** [#68](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/68), [#70](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/70), [#71](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/71), [#72](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/72).

**Contribuições por integrante**

- **Cícero Higor de Medeiros Carnaúba ([@cicerocarnauba](https://github.com/cicerocarnauba)).** Autenticação JWT e telas de login e cadastro, edição e dados de obra, precisão das medições, captura e galeria de fotos, revisão da sincronização offline, adequação à Etapa 2, infraestrutura em nuvem e ajuste do botão de encerramento de ciclo. [#4](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/4), [#11](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/11), [#28](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/28), [#33](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/33), [#37](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/37), [#38](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/38), [#45](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/45), [#54](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/54), [#57](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/57), [#58](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/58), [#59](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/59), [#60](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/60), [#67](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/67), [#69](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/69), [#71](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/71), [#72](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/72).
- **Emilly Wictoria Pinheiro Ferreira ([@Emilly-Pinheiro](https://github.com/Emilly-Pinheiro)).** Listagem de obras, integração do acompanhamento, importação de planilha, sincronização de dados, abas de obras, acesso à câmera e à galeria no perfil e padronização do nome da planilha-modelo. [#15](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/15), [#18](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/18), [#23](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/23), [#39](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/39), [#51](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/51), [#52](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/52), [#62](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/62), [#63](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/63).
- **Gabriel Ribeiro de Sousa ([@gabrielrbsousa](https://github.com/gabrielrbsousa)).** Estrutura hierárquica e progresso de obras, ciclos de medição, captura e filtro de fotos por ciclo, tela de perfil e ajustes de duração e fechamento dos modais. [#7](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/7), [#41](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/41), [#68](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/68), [commit `edf726b`](https://github.com/Layssaoliveira26/Projeto-Integrado-3/commit/edf726b).
- **Kawan Torres Lopes ([@kawantorres](https://github.com/kawantorres)).** Cadastro, exclusão e arquivamento de obras, geração e prévia da planilha final e geração, exportação e correções do relatório fotográfico. [#21](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/21), [#34](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/34), [#36](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/36), [#40](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/40), [#44](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/44), [#53](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/53), [#61](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/61).
- **Layssa da Silva de Oliveira ([@Layssaoliveira26](https://github.com/Layssaoliveira26)).** Estrutura inicial do projeto, configuração de ambiente e Docker, schemas PostgreSQL e SQLite, rotas de obras e medições, modelagem de fotografias e fluxos de obras arquivadas e encerradas. [#1](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/1), [#3](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/3), [#9](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/9), [#10](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/10), [#35](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/35), [commit `6c5d38a`](https://github.com/Layssaoliveira26/Projeto-Integrado-3/commit/6c5d38a).
- **Mel Barbosa Mello ([@abebuh21](https://github.com/abebuh21)).** Estrutura do frontend mobile, navegação e integração da Home, edição e filtros de obras, modais de feedback, botão de download da planilha-modelo e atualização da logo. [#25](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/25), [#29](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/29), [#50](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/50), [#55](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/55), [#70](https://github.com/Layssaoliveira26/Projeto-Integrado-3/pull/70).
