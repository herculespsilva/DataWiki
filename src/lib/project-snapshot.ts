import type {
  Prisma,
  Project,
  ProjectSectionValue,
  ProjectTemplateSection,
} from "@prisma/client";

export type ProjectSnapshot = {
  name: string;
  slug: string;
  status: string;
  assigneeUserId: string | null;
  tags: string[];
  sections: {
    sectionId: string;
    key: string;
    title: string;
    fieldType: string;
    markdown: string | null;
    textValue: string | null;
    boolValue: boolean | null;
    checklist: unknown;
    notes: string | null;
    completed: boolean;
  }[];
};

export function buildProjectSnapshot(
  project: Project & {
    values: (ProjectSectionValue & { section: ProjectTemplateSection })[];
  },
): ProjectSnapshot {
  return {
    name: project.name,
    slug: project.slug,
    status: project.status,
    assigneeUserId: project.assigneeUserId,
    tags: project.tags,
    sections: project.values
      .sort((a, b) => a.section.sortOrder - b.section.sortOrder)
      .map((v) => ({
        sectionId: v.sectionId,
        key: v.section.key,
        title: v.section.title,
        fieldType: v.section.fieldType,
        markdown: v.markdown,
        textValue: v.textValue,
        boolValue: v.boolValue,
        checklist: v.checklist,
        notes: v.notes,
        completed: v.completed,
      })),
  };
}

export function snapshotToJson(snapshot: ProjectSnapshot): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(snapshot)) as Prisma.InputJsonValue;
}
