# DataWiki

Plataforma web de **documentação técnica corporativa** (estilo Microsoft Learn / Azure DevOps Wiki): Markdown com preview, árvore de páginas, **multi-tenant**, **PostgreSQL**, **templates de projeto dinâmicos**, **versionamento** (wiki e projetos) com autor e diff, **SSO Microsoft (Entra ID)** e modo de desenvolvimento por e-mail.

## O que foi entregue

### Visão geral

- Aplicação **Next.js 14** (App Router), **TypeScript**, **Tailwind CSS**, **Prisma** e **PostgreSQL**.
- Interface inspirada em wiki corporativa Microsoft / Azure DevOps: **menu lateral em árvore**, **breadcrumb**, **cabeçalho com busca**, **tema claro e escuro**, tipografia e componentes consistentes.
- **Multi-tenant** com isolamento por `Tenant` e papéis em `TenantMember` (`OWNER`, `ADMIN`, `EDITOR`, `VIEWER`). Rotas de API sob `/api/tenants/[tenantSlug]/...` validam sessão e acesso ao tenant.

### Documentação wiki (Markdown)

- **Página principal do cliente** editável em Markdown (dashboard com projetos e servidores).
- **Subpáginas** em árvore (`parentId` em `WikiPage`).
- **Editor** com modo dividido (Markdown + preview em tempo real).
- Suporte a **GFM**: tabelas, listas de verificação, blocos de código.
- **Callouts** em bloco com primeira linha no estilo `[!NOTE]`, `[!TIP]`, `[!WARNING]`, `[!IMPORTANT]`, `[!CAUTION]` seguida do conteúdo.
- **Links internos** entre páginas: `[[slug-da-pagina|Título opcional]]` (resolvido para rotas da wiki do cliente).
- **Anexos** por contexto (página wiki, projeto ou página do cliente); ficheiros gravados em `uploads/<tenantId>/` (em produção, migrar para object storage).

### Versionamento e histórico (wiki)

- Cada alteração gera registo em `WikiPageVersion` com **autor**, **data/hora**, **tipo** (`CREATE`, `UPDATE`, `RESTORE`), **comentário opcional** e **conteúdo anterior**.
- Página de histórico com **diff entre duas versões** via query string `?v1=N&v2=M` (diff por linhas).
- **Restauração** de uma versão anterior (cria nova revisão do tipo restore).

### Autenticação

- **SSO Microsoft (Entra ID / Azure AD)** via NextAuth quando as variáveis `AZURE_AD_CLIENT_ID`, `AZURE_AD_CLIENT_SECRET` e `AZURE_AD_TENANT_ID` estão definidas.
- Em **desenvolvimento**, login alternativo por **e-mail** (provider `dev-email`) para testar sem Azure.
- Novos utilizadores podem ser associados ao tenant `demo` (ver seed e eventos NextAuth).

### Clientes, servidores e projetos

- **Clientes**: nome, slug, corpo Markdown, tags, ambiente, status.
- **Servidores** por cliente (hostname, IP, função, ambiente, status, notas Markdown, tags).
- **Projetos** por cliente, cada um ligado a um **template**; preenchimento por **secções dinâmicas** (campos no banco, não hardcoded na app).

### Templates de projeto dinâmicos (PostgreSQL)

- **Templates** (`ProjectTemplate`) e **secções** (`ProjectTemplateSection`) com `key`, título, ordem, texto de ajuda e **tipo de campo**: `MARKDOWN`, `LONG_TEXT`, `TEXT`, `CHECKLIST`, `BOOLEAN`.
- **Valores** por projeto (`ProjectSectionValue`): a interface do projeto **lê sempre a estrutura atual do template**; alterar títulos, ordem ou tipos reflete na visualização de todos os projetos desse template.
- **Novas secções** adicionadas ao template criam automaticamente linhas de valor em **todos** os projetos já vinculados.
- **Remoção de secções** só é aplicada quando não existem valores associados (evita perda de dados).
- Seed inclui exemplos (onboarding, assessment, migração de BD, DR, etc.).

### Versionamento de projetos

- Snapshots em JSON em `ProjectVersion` a cada alteração relevante, com **autor**, **tipo** e **nota**.
- Página de histórico com **diff agregado** (texto + Markdown das secções) entre duas versões (`?v1=&v2=`) e **restauração** de snapshot.

### Horas, tickets e busca

- **Lançamento de horas** por projeto (`TimeEntry`) com data, horas e descrição.
- **API de tickets** (`Ticket`) associáveis a cliente, servidor e projeto.
- **Busca e filtros** em `/t/[tenant]/search`: texto, escopo (tudo / wiki / clientes / servidores / projetos), cliente, template, tag, ambiente, status, responsável (id de utilizador).

### Ficheiros importantes no repositório

| Área | Localização |
|------|-------------|
| Modelo de dados | `prisma/schema.prisma` |
| Migração inicial | `prisma/migrations/0_init/migration.sql` |
| Dados de demonstração | `prisma/seed.ts` (tenant `demo`, cliente `acme`, templates, wiki, projeto) |
| Variáveis de ambiente (exemplo) | `.env.example` |
| Postgres local | `docker-compose.yml` |
| Rotas da app | `src/app/t/...`, `src/app/login`, APIs em `src/app/api/...` |

### Evoluções recomendadas (fora do âmbito inicial)

- Painel para **criação e gestão de tenants** e convites de membros (além do fluxo demo/seed).
- **Busca full-text** (índices PostgreSQL `tsvector` ou motor dedicado) para grandes volumes.
- **Anexos** em armazenamento cloud com URLs assinadas e políticas de retenção.

## Stack

- Next.js 14 (App Router), TypeScript, Tailwind CSS
- Prisma ORM + PostgreSQL
- NextAuth.js (Azure AD + credenciais em dev)
- Markdown: `react-markdown`, GFM, callouts estilo `[!NOTE]`

## Requisitos

- Node.js 20+
- PostgreSQL 16+ (local: `docker compose up -d`)

## Configuração

1. Copie o ambiente:

   ```bash
   cp .env.example .env
   ```

2. Ajuste `DATABASE_URL` e gere um segredo forte para `AUTH_SECRET`.

3. **SSO Microsoft (opcional mas recomendado em produção)**  
   No [portal Azure](https://portal.azure.com) → *App registrations* → nova aplicação → anote:

   - `AZURE_AD_CLIENT_ID`
   - `AZURE_AD_CLIENT_SECRET`
   - `AZURE_AD_TENANT_ID` (ou `common` para multi-tenant)

   Em *Authentication*, adicione redirect URI:  
   `https://seu-dominio/api/auth/callback/azure-ad`  
   (em dev: `http://localhost:3000/api/auth/callback/azure-ad`)

4. Banco de dados:

   ```bash
   docker compose up -d
   npm run db:migrate
   npm run db:seed
   ```

5. Desenvolvimento:

   ```bash
   npm install
   npm run dev
   ```

   Acesse `http://localhost:3000`, faça login (e-mail em dev ou Microsoft se configurado) e abra o tenant de demonstração: `/t/demo`.

## Multi-tenant e papéis

- Cada registro em `Tenant` isola clientes, wikis, templates e projetos.
- `TenantMember` define papel: `OWNER`, `ADMIN`, `EDITOR`, `VIEWER`.
- APIs em `/api/tenants/[tenantSlug]/...` validam sessão e associação ao tenant.

O seed cria o tenant `demo` e associa novos utilizadores (Azure ou dev) a esse tenant.

## Modelo de dados (resumo)

- **Cliente**: página principal em Markdown + metadados (tags, ambiente, status).
- **WikiPage**: árvore (`parentId`), Markdown, versionamento em `WikiPageVersion` (autor, tipo, nota, conteúdo anterior).
- **ProjectTemplate** + **ProjectTemplateSection**: estrutura mestra no banco (título, key, tipo de campo).
- **Project** + **ProjectSectionValue**: dados preenchidos; a UI do projeto **lê as seções do template** — alterar o template reflete na visualização; novas seções criam linhas de valor para projetos existentes.
- **Server**, **Ticket**, **TimeEntry**, **Attachment** ligados a tenant/cliente/projeto/wiki.

## Busca

Página `/t/[tenant]/search` com filtros por texto, escopo (wiki/clientes/servidores/projetos), cliente, template, tag, ambiente, status e responsável (id de utilizador).

## Anexos

Upload em disco local (`uploads/<tenantId>/`). Em produção, substitua por armazenamento de objetos (S3/Blob) e URLs assinadas.

## Scripts npm

| Script        | Descrição              |
|---------------|------------------------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run db:migrate` | Aplica migrações (`prisma migrate deploy`) |
| `npm run db:push` | Sincroniza schema (sem histórico de migração) |
| `npm run db:seed` | Dados de demonstração |

## Segurança (produção)

- Defina `AUTH_SECRET` forte, HTTPS e `NEXTAUTH_URL` correto.
- Restrinja CORS e rate limiting no reverse proxy.
- Não exponha `uploads/` publicamente sem controlo de acesso.
- Revise papéis e criação de tenants (hoje orientado a operação interna).

Licença: uso interno / conforme a política da sua organização.
