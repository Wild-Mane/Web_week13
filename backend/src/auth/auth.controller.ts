import {
  Controller,
  Body,
  Get,
  Post,
  Patch,
  UseGuards,
  Req,
  Res,
  HttpCode,
  BadRequestException,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Response } from "express";
import { Transform } from "class-transformer";
import { IsEmail, IsString, Length, MaxLength } from "class-validator";
import bcrypt from "bcrypt";
import { Db } from "../db";
import { JwtAuthGuard, profile, Session } from "./guards/jwt-auth.guard";
class Login {
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;
  @IsString() @Length(8, 72) password!: string;
}
class Register extends Login {
  @IsString() @Length(1, 80) name!: string;
  @IsString() confirmPassword!: string;
}
class Rename {
  @IsString() @Length(1, 80) name!: string;
}
const production = process.env.NODE_ENV === "production";
const options = {
  httpOnly: true,
  sameSite: production ? ("none" as const) : ("strict" as const),
  secure: production,
  partitioned: production,
  path: "/",
};
@Controller("auth")
export class AuthController {
  constructor(
    private db: Db,
    private jwt: JwtService,
  ) {}
  @Post("register") async register(@Body() data: Register) {
    const { email, password, confirmPassword } = data;
    if (
      !data.name.trim() ||
      password !== confirmPassword ||
      !password.trim() ||
      Buffer.byteLength(password) > 72
    )
      throw new BadRequestException(
        "Periksa nama dan kecocokan kata sandi (maksimal 72 byte).",
      );
    return this.db.user.create({
      data: {
        email,
        name: data.name.trim(),
        passwordHash: await bcrypt.hash(password, 12),
      },
      select: profile,
    });
  }
  @Post("login") @HttpCode(200) async login(
    @Body() data: Login,
    @Res({ passthrough: true }) res: Response,
  ) {
    const account = await this.db.user.findUnique({
      where: { email: data.email },
    });
    if (
      !account ||
      Buffer.byteLength(data.password) > 72 ||
      !(await bcrypt.compare(data.password, account.passwordHash))
    )
      throw new UnauthorizedException("Email atau kata sandi salah.");
    const { id, name, email } = account;
    res.cookie("taskmate", this.jwt.sign({ sub: id }, { expiresIn: "8h" }), {
      ...options,
      maxAge: 28800000,
    });
    return { id, name, email };
  }
  @Post("logout") @HttpCode(204) logout(
    @Res({ passthrough: true }) res: Response,
  ) {
    res.clearCookie("taskmate", options);
  }
  @Get("me") @UseGuards(JwtAuthGuard) me(@Req() req: Session) {
    return req.user;
  }
  @Patch("me") @UseGuards(JwtAuthGuard) rename(
    @Req() req: Session,
    @Body() body: Rename,
  ) {
    if (!body.name.trim()) throw new BadRequestException();
    return this.db.user.update({
      where: { id: req.user.id },
      data: { name: body.name.trim() },
      select: profile,
    });
  }
}
