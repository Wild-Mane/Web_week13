import { Injectable } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
@Injectable()
export class Db extends PrismaClient {
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
