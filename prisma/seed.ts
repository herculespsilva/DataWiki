import {
  PrismaClient,
  ProjectSectionFieldType,
  TenantRole,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: "demo" },
    update: {},
    create: {
      name: "Organização Demo",
      slug: "demo",
    },
  });

  const templates = [
    {
      name: "Onboarding de cliente",
      slug: "onboarding-cliente",
      description: "Checklist e documentação inicial de entrada do cliente.",
      sections: [
        { key: "objetivo", title: "Objetivo", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "escopo", title: "Escopo", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "premissas", title: "Premissas", fieldType: ProjectSectionFieldType.LONG_TEXT },
        { key: "riscos", title: "Riscos", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "cronograma", title: "Cronograma", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "entregaveis", title: "Entregáveis", fieldType: ProjectSectionFieldType.CHECKLIST },
        { key: "responsaveis", title: "Responsáveis", fieldType: ProjectSectionFieldType.TEXT },
        { key: "checklist-tecnico", title: "Checklist técnico", fieldType: ProjectSectionFieldType.CHECKLIST },
        { key: "evidencias", title: "Evidências", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "aprovacoes", title: "Aprovações", fieldType: ProjectSectionFieldType.BOOLEAN },
      ],
    },
    {
      name: "Assessment de ambiente",
      slug: "assessment-ambiente",
      description: "Levantamento técnico do ambiente existente.",
      sections: [
        { key: "objetivo", title: "Objetivo", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "escopo", title: "Escopo analisado", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "inventario", title: "Inventário", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "gaps", title: "Gaps e recomendações", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "riscos", title: "Riscos identificados", fieldType: ProjectSectionFieldType.LONG_TEXT },
        { key: "checklist", title: "Checklist de coleta", fieldType: ProjectSectionFieldType.CHECKLIST },
      ],
    },
    {
      name: "Migração de banco de dados",
      slug: "migracao-banco",
      description: "Planejamento e execução de migração de dados.",
      sections: [
        { key: "objetivo", title: "Objetivo", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "escopo", title: "Escopo da migração", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "premissas", title: "Premissas", fieldType: ProjectSectionFieldType.LONG_TEXT },
        { key: "cronograma", title: "Cronograma", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "rollback", title: "Plano de rollback", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "validacao", title: "Validação pós-migração", fieldType: ProjectSectionFieldType.CHECKLIST },
        { key: "evidencias", title: "Evidências", fieldType: ProjectSectionFieldType.MARKDOWN },
      ],
    },
    {
      name: "DR / Disaster recovery",
      slug: "disaster-recovery",
      description: "Plano e testes de recuperação de desastres.",
      sections: [
        { key: "objetivo", title: "Objetivo", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "rto-rpo", title: "RTO / RPO", fieldType: ProjectSectionFieldType.TEXT },
        { key: "procedimentos", title: "Procedimentos", fieldType: ProjectSectionFieldType.MARKDOWN },
        { key: "testes", title: "Registro de testes", fieldType: ProjectSectionFieldType.CHECKLIST },
        { key: "aprovacao", title: "Aprovação", fieldType: ProjectSectionFieldType.BOOLEAN },
      ],
    },
  ];

  for (let ti = 0; ti < templates.length; ti++) {
    const t = templates[ti];
    const tpl = await prisma.projectTemplate.upsert({
      where: {
        tenantId_slug: { tenantId: tenant.id, slug: t.slug },
      },
      update: { name: t.name, description: t.description },
      create: {
        tenantId: tenant.id,
        name: t.name,
        slug: t.slug,
        description: t.description,
      },
    });

    await prisma.projectTemplateSection.deleteMany({
      where: { templateId: tpl.id },
    });

    for (let i = 0; i < t.sections.length; i++) {
      const s = t.sections[i];
      await prisma.projectTemplateSection.create({
        data: {
          templateId: tpl.id,
          key: s.key,
          title: s.title,
          sortOrder: i,
          fieldType: s.fieldType,
        },
      });
    }
  }

  const client = await prisma.client.upsert({
    where: {
      tenantId_slug: { tenantId: tenant.id, slug: "acme" },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "Cliente ACME",
      slug: "acme",
      bodyMarkdown: `# Cliente ACME

Bem-vindo à **área do cliente**. Use o menu lateral para navegar entre **wiki**, **servidores** e **projetos**.

> [!NOTE]
> Este é um ambiente de demonstração. Conecte o **Microsoft Entra ID** para SSO corporativo.

## Links internos

- [[visao-geral|Visão geral]]
- [[runbook-incidentes|Runbook de incidentes]]
`,
      tags: ["produção", "prioridade-alta"],
      environment: "Produção",
      status: "Ativo",
    },
  });

  await prisma.wikiPage.upsert({
    where: {
      clientId_slug: { clientId: client.id, slug: "visao-geral" },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      clientId: client.id,
      title: "Visão geral",
      slug: "visao-geral",
      contentMarkdown: `# Visão geral

Infraestrutura crítica documentada nesta wiki.

| Ambiente | Status |
|----------|--------|
| Produção | OK |

## Checklist rápido

- [x] Acesso VPN
- [ ] DR testado no trimestre
`,
      sortOrder: 0,
    },
  });

  await prisma.wikiPage.upsert({
    where: {
      clientId_slug: { clientId: client.id, slug: "runbook-incidentes" },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      clientId: client.id,
      title: "Runbook de incidentes",
      slug: "runbook-incidentes",
      contentMarkdown: `# Runbook

> [!WARNING]
> Em caso de indisponibilidade, siga a ordem abaixo.

\`\`\`bash
# Verificar saúde
curl -sf https://status.example/health
\`\`\`
`,
      sortOrder: 1,
    },
  });

  const onboardingTpl = await prisma.projectTemplate.findFirst({
    where: { tenantId: tenant.id, slug: "onboarding-cliente" },
    include: { sections: true },
  });

  if (onboardingTpl) {
    const proj = await prisma.project.upsert({
      where: {
        clientId_slug: { clientId: client.id, slug: "onboarding-2025" },
      },
      update: {},
      create: {
        tenantId: tenant.id,
        clientId: client.id,
        templateId: onboardingTpl.id,
        name: "Onboarding 2025",
        slug: "onboarding-2025",
        status: "em-andamento",
        tags: ["onboarding"],
      },
    });

    for (const sec of onboardingTpl.sections) {
      await prisma.projectSectionValue.upsert({
        where: {
          projectId_sectionId: { projectId: proj.id, sectionId: sec.id },
        },
        update: {},
        create: {
          projectId: proj.id,
          sectionId: sec.id,
          markdown:
            sec.key === "objetivo"
              ? "Formalizar entrada operacional do cliente."
              : "",
          completed: sec.key === "aprovacoes" ? false : false,
          checklist:
            sec.fieldType === ProjectSectionFieldType.CHECKLIST
              ? [
                  { label: "Kickoff realizado", done: true },
                  { label: "Acessos provisionados", done: false },
                ]
              : undefined,
        },
      });
    }
  }

  await prisma.server.upsert({
    where: {
      clientId_hostname: {
        clientId: client.id,
        hostname: "srv-app-01.acme.local",
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      clientId: client.id,
      hostname: "srv-app-01.acme.local",
      ipAddress: "10.0.1.10",
      role: "Aplicação",
      environment: "Produção",
      status: "online",
      notesMarkdown: "Servidor principal da aplicação.",
      tags: ["windows", "critico"],
    },
  });

  console.log("Seed concluído: tenant `demo`, cliente `acme`, templates e projeto de exemplo.");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
