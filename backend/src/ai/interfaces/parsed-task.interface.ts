import type { Priority } from "@prisma/client";
export interface ParsedTask {
  title: string;
  course: string | null;
  description: string | null;
  dueDate: string | null;
  priority: Priority;
  warning?: string;
}
