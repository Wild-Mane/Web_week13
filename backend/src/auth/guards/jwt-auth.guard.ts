import { Injectable } from "@nestjs/common";
import { AuthGuard, PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";
import { ConfigService } from "@nestjs/config";
import { Request } from "express";
import { Db } from "../../db";
export const profile = { id: true, name: true, email: true };
export type Session = Request & {
  user: { id: string; name: string; email: string };
};
@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {}
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private db: Db,
  ) {
    // Hanya cookie sesi bertanda tangan yang menentukan pemilik tugas.
    super({
      jwtFromRequest: (req: Request) => req.cookies?.taskmate,
      secretOrKey: config.getOrThrow("JWT_SECRET"),
      algorithms: ["HS256"],
    });
  }
  validate({ sub }: { sub: string }) {
    return this.db.user.findUnique({ where: { id: sub }, select: profile });
  }
}
