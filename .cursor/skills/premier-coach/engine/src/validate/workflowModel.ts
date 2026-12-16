import { z } from "zod";

export const SourceRefSchema = z.object({
  path: z.string().min(1),
  branch: z.string().min(1),
  commit: z.string().optional(),
});

export const WorkflowSchema = z.object({
  feature: z.string().min(1),
  defaultPath: z.string().min(1),
  screens: z.array(z.string()),
  nodes: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      type: z.enum(["start", "screen", "action", "decision", "end"]),
    })
  ),
  edges: z.array(
    z.object({
      from: z.string(),
      to: z.string(),
      label: z.string().optional(),
    })
  ),
  requiredData: z.array(
    z.object({
      field: z.string(),
      required: z.boolean(),
      sources: z.array(SourceRefSchema).min(1),
    })
  ),
  scenarios: z.array(
    z.object({
      name: z.string(),
      kind: z.enum(["happy", "alternate", "exception"]),
      steps: z.array(z.string()),
      sources: z.array(SourceRefSchema).min(1),
    })
  ),
  customerUsageScenarios: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      actor: z.string(),
      goal: z.string(),
      steps: z.array(z.string()),
      outcome: z.string(),
      sources: z.array(SourceRefSchema).min(1),
    })
  ),
  mockupScreens: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      order: z.number(),
      narrative: z.string().optional(),
      screenshot: z.string().optional(),
      prerequisites: z.array(
        z.object({
          text: z.string(),
          sources: z.array(SourceRefSchema).min(1),
        })
      ),
      controls: z.array(
        z.object({
          id: z.string(),
          label: z.string(),
          controlType: z.string().optional(),
          dataSource: z.string(),
          prerequisites: z.array(z.string()),
          sources: z.array(SourceRefSchema).min(1),
        })
      ),
    })
  ),
  sources: z.array(SourceRefSchema),
});

export type WorkflowDocument = z.infer<typeof WorkflowSchema>;