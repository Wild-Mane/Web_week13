import axios from "axios";
import { toast } from "sonner";
const baseURL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:3000" : "");
if (!baseURL || new URL(baseURL).origin !== baseURL ||
    (import.meta.env.PROD && !baseURL.startsWith("https://"))) {
  throw new Error("VITE_API_URL harus berupa origin API HTTPS.");
}

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { "X-TaskMate": "1" },
  timeout: 25000,
});
export const message = (e: unknown) =>
  (axios.isAxiosError(e) && e.response?.data.message) ||
  "Koneksi terputus. Periksa jaringan atau server.";
export const fail = (e: unknown) => {
  toast.error(message(e));
};
export type User = { name: string; email: string; id: string };
export const statuses = {
  pending: "Belum dikerjakan",
  in_progress: "Sedang dikerjakan",
  completed: "Selesai",
};
export const priorities = { high: "Tinggi", medium: "Sedang", low: "Rendah" };
export type Task = {
  id: string;
  title: string;
  description: string | null;
  course: string | null;
  dueDate: string | null;
  priority: keyof typeof priorities;
  status: keyof typeof statuses;
  createdAt: string;
};
export type Draft = Partial<Task> & { warning?: string };
export type Stats = Record<
  keyof typeof statuses | "total" | "percent" | "overdue",
  number
> & { upcoming: Task[] };
export const dateLabel = (
  date: string | Date,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
  },
) =>
  new Date(date).toLocaleString("id-ID", {
    ...options,
    timeZone: "Asia/Jakarta",
  });
// datetime-local tidak menyimpan zona. Tampilkan jam WIB meski perangkat ada di zona lain.
export const local = (date: string | Date) =>
  new Date(+new Date(date) + 7 * 3600000).toISOString().slice(0, 16);
export const late = (task: Task) =>
  task.status !== "completed" &&
  task.dueDate &&
  Date.parse(task.dueDate) < Date.now();
