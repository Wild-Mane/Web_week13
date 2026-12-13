import { Controller, Post, UseGuards, Body, HttpCode } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { AiService } from "./ai.service";
import { ParseTaskDto } from "./dto/parse-task.dto";
@Controller("ai")
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private service: AiService) {}
  @Throttle({ default: { limit: 12, ttl: 60000 } })
  @Post("parse-task")
  @HttpCode(200)
  parse(@Body() dto: ParseTaskDto) {
    return this.service.parseTask(dto.text);
  }
}
