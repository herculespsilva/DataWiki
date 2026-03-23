# DataWiki

Plataforma web de **documentação técnica corporativa** (estilo Microsoft Learn / Azure DevOps Wiki): Markdown com preview, árvore de páginas, **multi-tenant**, **PostgreSQL**, **templates de projeto dinâmicos**, **versionamento** (wiki e projetos) com autor e diff, **SSO Microsoft (Entra ID)** e modo de desenvolvimento por e-mail.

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
