# Gerenciador de Pedidos — Mobile

Aplicativo React Native (Expo) da **Neide Construções & Rações** para gestão de entregas. Ele replica o fluxo e a identidade visual do projeto web `FRONT` e se comunica apenas com o projeto `BACK`.

```
MOBILE  →  BACK (API na porta 8080)  →  db (MySQL no docker-compose)
```

O app **não** acessa o banco de dados. Toda persistência passa pela API Spring Boot.

---

## Sumário

- [Visão geral](#visão-geral)
- [Arquitetura](#arquitetura)
- [Requisitos](#requisitos)
- [Instalação e execução](#instalação-e-execução)
- [Configuração da API](#configuração-da-api)
- [Telas e funcionalidades](#telas-e-funcionalidades)
- [Endpoints utilizados](#endpoints-utilizados)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Identidade visual e ícones](#identidade-visual-e-ícones)
- [Autenticação](#autenticação)
- [Solução de problemas](#solução-de-problemas)

---

## Visão geral

| Item | Detalhe |
| --- | --- |
| Pasta | `MOBILE/gerenciador` |
| Stack | React Native 0.88, Expo SDK 58, Expo Router |
| Backend | `BACK/main` (Spring Boot, JWT) |
| Banco | serviço `db` do `docker-compose.yml` (MySQL `PedidosDB`) |
| Telas | Login, Home, Detalhes do pedido, Adicionar/Editar pedido |

O layout (cores laranja, vinho e dourado, logo Neide, filtros de status e botões) foi portado do `FRONT`. As telas foram adaptadas para celular (empilhamento vertical), mantendo as mesmas regras de negócio.

---

## Arquitetura

```
┌─────────────┐     HTTP + JWT      ┌──────────────┐     JDBC      ┌──────────┐
│   MOBILE    │ ──────────────────► │     BACK     │ ────────────► │    db    │
│ Expo / RN   │  :8080              │ Spring Boot  │               │  MySQL   │
└─────────────┘                     └──────────────┘               └──────────┘
```

1. O usuário autentica em `POST /auth/login`.
2. O token JWT é gravado no aparelho com **Expo SecureStore**.
3. As demais chamadas enviam `Authorization: Bearer <token>`.
4. O BACK valida o token, consulta ou grava no MySQL e devolve JSON.

O mobile pode rodar no **Expo Go** (celular na mesma rede) ou em emulador. Ele não entra no `docker-compose`; só o BACK e o `db` precisam estar no ar.

---

## Requisitos

- Node.js 18 ou superior
- Conta Expo e o app **Expo Go** no celular **ou** Android Studio / Xcode
- BACK e MySQL em execução (`docker compose up` na raiz do repositório, ou BACK local na porta 8080)

---

## Instalação e execução

```bash
cd MOBILE/gerenciador
cp example.env .env
npm install
npm start
```

O arquivo `.npmrc` define `legacy-peer-deps=true`, e o `package.json` usa `overrides` para alinhar `react` e `react-dom` na 19.3.0 (versão do Expo SDK 58). O EAS Build instala com `npm ci`, então o `package-lock.json` precisa permanecer sincronizado com o `package.json`.

Não use `npm audit fix --force`: isso troca o Expo SDK e quebra o projeto.

Depois:

- **Celular:** abra o Expo Go e leia o QR Code do terminal
- **Android:** `npm run android`
- **iOS (somente macOS):** `npm run ios`

O BACK precisa responder em `EXPO_PUBLIC_API_URL` **antes** do login. Com Docker:

```bash
docker compose up
```

Isso sobe `app-backend` em `8080` e `db` em `3306`.

---

## Configuração da API

A URL vem da variável `EXPO_PUBLIC_API_URL` no `.env` (veja `example.env`).

| Ambiente | Valor sugerido |
| --- | --- |
| Celular na mesma Wi-Fi | `http://SEU_IP_LOCAL:8080` |
| Padrão herdado do FRONT | `http://192.168.18.171:8080` |
| Emulador Android | `http://10.0.2.2:8080` |
| Simulador iOS | `http://localhost:8080` |

HTTP sem TLS é permitido no app (`usesCleartextTraffic` via `expo-build-properties` no Android e ATS no iOS) porque a API de homologação usa `http://`.

Depois de alterar o `.env`, recarregue o app por completo (Reload no Expo Go). Variáveis `EXPO_PUBLIC_` entram no bundle do cliente; não coloque segredos nelas.

---

## Telas e funcionalidades

Rotas do Expo Router em `src/app/`, com a lógica nas pastas equivalentes às do FRONT.

| Rota | Tela | O que faz |
| --- | --- | --- |
| `/` | Login | Login e senha; grava o JWT e vai para a Home |
| `/home` | Home | Lista pedidos, filtros, exclusão, atalho para novo pedido |
| `/infoPedido` | Informações | Dados do cliente, itens, WhatsApp, impressão, marcar entregue |
| `/AddEdit` | Adicionar / Editar | Cadastro ou edição de cliente, endereço, telefone e itens |

### Home

- Lista `GET /pedidos/projection`
- Filtros: **Atrasado**, **Pendente**, **Entregue**
- Pedido **pendente** há mais de 1 hora vira **atrasado** (`PUT /pedidos/atualizarStatus`)
- Toque no pedido abre os detalhes (`GET /pedidos/listar?id=`)
- Ícone de lixeira chama `DELETE /pedidos/excluir?id=`
- **Sair** apaga o token e volta ao login
- Puxe a lista para atualizar (pull to refresh)

### Adicionar / Editar

- Novo pedido: `POST /pedidos/cadastrar` com status `pendente`
- Edição: `PUT /pedidos/atualizar?id=`
- É obrigatório preencher cliente, endereço, telefone e pelo menos um item
- Total do item = `(preço × quantidade) + taxa`

### Detalhes do pedido

- **WhatsApp:** abre `https://wa.me/` com orçamento formatado (DDD 10/11 dígitos recebe o `55`)
- **Imprimir:** `expo-print` com o mesmo texto do orçamento
- **Marcar como entregue:** `PUT /pedidos/atualizarStatus?id=&novoStatus=entregue`
- Logo no topo volta para a Home

---

## Endpoints utilizados

Base: `EXPO_PUBLIC_API_URL`

| Método | Caminho | Uso |
| --- | --- | --- |
| `POST` | `/auth/login` | Autenticação (`login`, `senha`) |
| `GET` | `/pedidos/projection` | Lista resumida (id, cliente, data, status) |
| `GET` | `/pedidos/listar?id=` | Pedido completo com itens |
| `POST` | `/pedidos/cadastrar` | Novo pedido |
| `PUT` | `/pedidos/atualizar?id=` | Editar pedido |
| `PUT` | `/pedidos/atualizarStatus?id=&novoStatus=` | Status (`pendente`, `atrasado`, `entregue`) |
| `DELETE` | `/pedidos/excluir?id=` | Excluir pedido |

Rotas de pedidos exigem perfil `ADMIN` no BACK. Sessão inválida (401/403) devolve o usuário ao login.

---

## Estrutura do projeto

```
MOBILE/gerenciador/
├── .npmrc                   # legacy-peer-deps para o npm 11 / EAS
├── app.json                 # Nome, ícones, splash, scheme, HTTP claro
├── example.env              # Modelo de EXPO_PUBLIC_API_URL
├── index.js                 # Entrada (expo-router)
├── assets/
│   ├── Neide.jpg            # Logo nas telas (mesma do FRONT)
│   ├── icon.png             # Ícone 1024×1024 (iOS / loja)
│   ├── android-icon-*.png   # Ícone adaptativo Android
│   ├── splash-icon.png      # Splash
│   └── favicon.png
├── scripts/GenerateIcons.java
├── scripts/eas-build.js      # Dispara o EAS com o caminho gravado no Git
└── src/
    ├── app/                 # Rotas Expo Router
    │   ├── _layout.jsx
    │   ├── index.jsx        # Login
    │   ├── home.jsx
    │   ├── infoPedido.jsx
    │   └── AddEdit.jsx
    ├── login/
    ├── home/
    ├── informations/
    ├── AddEdit/
    ├── components/spinner-loading/
    ├── services/api.js      # fetch + JWT + formatadores
    ├── services/auth.js     # SecureStore
    ├── store/pedidoStore.js # Pedido selecionado entre telas
    └── theme.js             # Paleta copiada do FRONT
```

---

## Identidade visual e ícones

Paleta principal (igual ao FRONT):

| Uso | Cor |
| --- | --- |
| Fundo das telas | `#f67704` |
| Faixas e cards | `#3b0503` + dourado `#FEDC57` |
| Entrar / salvar | `#0C5806` / `#065f06` |
| Sair / cancelar | vermelho |
| Logo / ícone do app | laranja da marca `#FF7512` |

O ícone do aplicativo foi gerado a partir de `FRONT/gerenciador/public/Neide.jpg` (a mesma logo da tela de login do FRONT):

- `icon.png` — quadrado 1024×1024, logo centralizada, fundo da marca
- `android-icon-foreground.png` — logo na zona segura do Adaptive Icon
- `android-icon-background.png` — fundo sólido `#FF7512`
- `android-icon-monochrome.png` — wordmark branco (ícone temático Android 13+)
- `splash-icon.png` — splash com a logo
- `favicon.png` — versão 192×192

Para regenerar os PNGs depois de atualizar a logo no FRONT:

```bash
cd MOBILE/gerenciador
javac -encoding UTF-8 scripts/GenerateIcons.java
java -cp scripts GenerateIcons ../..
```

Os caminhos dos arquivos estão em `app.json` (`icon`, plugin `expo-splash-screen`, `android.adaptiveIcon`).

---

## Autenticação

- Login bem-sucedido: token em SecureStore na chave `token`
- `apiFetch` inclui `Authorization: Bearer` automaticamente
- Sair ou 401/403: o token é removido e a rota volta para `/`
- O token é um dado de sessão, não um segredo de servidor; a chave JWT continua só no BACK (`JWT_SECRET`)

---

## Solução de problemas

**Não conecta na API**  
Confira se o BACK está no ar, se o IP no `.env` é o da máquina (não `localhost` no celular físico) e se o celular está na mesma rede. No emulador Android use `10.0.2.2`.

**Login ou senha incorretos (403)**  
O usuário precisa existir no banco e ter perfil que o BACK aceite nas rotas de pedido (`ADMIN`).

**Sessão expirada ao listar pedidos**  
O JWT expirou ou é inválido. Faça login de novo.

**Ícone antigo no aparelho**  
O Expo Go usa o ícone do próprio Expo Go. O ícone Neide aparece em **development build**, **preview** ou **produção** (`eas build`).

**Splash não atualiza no iOS**  
Limpe o cache nativo ao gerar o binário (`npx expo run:ios --no-build-cache`) ou faça um build de preview/produção.

---

## Gerar o APK (Android)

Não instale `eas-cli` com `npm install eas-cli` neste projeto. Use sempre o **npx** (versão mais recente, fora do `package.json`):

```bash
cd MOBILE/gerenciador
npx --yes eas-cli@latest login
npx --yes eas-cli@latest whoami
npm run build:apk
```

`npm run build:apk` chama `scripts/eas-build.js`, que dispara o EAS com o caminho **exato** gravado no Git (`MOBILE/gerenciador`). No Git Bash do Windows o diretório corrente costuma aparecer em minúsculas (`mobile/gerenciador`); o EAS Build roda em Linux e aí não encontra o `package.json`.

Se aparecer `Cannot find module 'indent-string'`, o cache do npx ficou corrompido. Apague a pasta `_npx` do cache do npm e rode de novo:

```bash
rm -rf "$LOCALAPPDATA/npm-cache/_npx"
npx --yes eas-cli@latest --version
```

Isso usa o perfil `preview` do `eas.json`, que gera **.apk** (`android.buildType: "apk"`) para instalar no celular ou emulador. Na primeira vez:

1. Crie/entre na conta em [expo.dev](https://expo.dev/signup)
2. Rode `npx --yes eas-cli@latest login`
3. Aceite criar o projeto no Expo e gerar o keystore (o EAS guarda a chave)

Quando o build terminar, o CLI mostra o link para baixar o `.apk`.

**No Windows, não use `--local`.** O EAS recusa build local de Android nesta plataforma (`Unsupported platform, macOS or Linux is required`). O comando certo no Windows é o da nuvem (`npm run build:apk`, sem `--local`).

Se o build na nuvem falhar com `package.json does not exist in .../mobile/gerenciador` (às vezes mascarado como *Build complete hook*), use `npm run build:apk` em vez de chamar o `eas-cli` direto no Git Bash.

Se a fase **Install dependencies** falhar com `npm ci` e lockfile fora de sincronia, rode `npx @expo/agent-cli install --fix` e confira se `.npmrc` ainda existe. Não apague o `.npmrc` nem rode `npm audit fix --force`.

### Build na sua máquina (não Windows)

`eas build --local` só funciona em **macOS ou Linux** (ou [WSL2](https://learn.microsoft.com/en-us/windows/wsl/install) no Windows).

```bash
npx --yes eas-cli@latest build -p android --profile preview --local
```

Com Android Studio no Windows, dá para gerar o APK pelo Gradle (não é o EAS local):

```bash
npx expo prebuild -p android
npx expo run:android --variant release
```

O APK fica em `android/app/build/outputs/apk/release/`.

O perfil `production` gera **.aab** (Play Store), não APK.
