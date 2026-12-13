import {
  Controller,
  Body,
  Get,
  Post,
  Patch,
  Delete,
  UseGuards,
  Req,
  Param,
  HttpCode,
} from "@nestjs/common";
import { Db } from "../db";
import { JwtAuthGuard, Session } from "../auth/guards/jwt-auth.guard";
import { CreateTask, EditTask } from "./task.dto";
@UseGuards(JwtAuthGuard)
@Controller()
export class TasksController {
  constructor(private db: Db) {}
  @Get("tasks") list(@Req() r: Session) {
    return this.db.task.findMany({
      where: { userId: r.user.id },
      orderBy: { createdAt: "desc" },
    });
  }
  @Post("tasks") create(@Req() r: Session, @Body() data: CreateTask) {
    return this.db.task.create({ data: { ...data, userId: r.user.id } });
  }
  @Get("tasks/:id") detail(@Req() r: Session, @Param("id") id: string) {
    return this.db.task.findFirstOrThrow({ where: { id, userId: r.user.id } });
  }
  @Patch("tasks/:id") edit(
    @Req() r: Session,
    @Param("id") id: string,
    @Body() data: EditTask,
  ) {
    return this.db.task.update({ where: { id, userId: r.user.id }, data });
  }
  @Delete("tasks/:id") @HttpCode(204) async remove(
    @Req() r: Session,
    @Param("id") id: string,
  ) {
    await this.db.task.delete({ where: { id, userId: r.user.id } });
  }
  @Get("dashboard/statistics") async statistics(@Req() r: Session) {
    const rows = await this.list(r),
      now = new Date();
    const open = rows.filter((t) => t.status !== "completed");
    const completed = rows.length - open.length;
    return {
      total: rows.length,
      pending: rows.filter((t) => t.status === "pending").length,
      in_progress: open.filter((t) => t.status === "in_progress").length,
      completed,
      overdue: open.filter((t) => t.dueDate && t.dueDate < now).length,
      percent: rows.length ? Math.round((completed * 100) / rows.length) : 0,
      upcoming: open
        .filter((t) => t.dueDate && t.dueDate >= now)
        .sort((a, b) => Number(a.dueDate) - Number(b.dueDate))
        .slice(0, 5),
    };
  }
}
