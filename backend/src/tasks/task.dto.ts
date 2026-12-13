import { Transform } from "class-transformer";
import {
  IsEnum,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  ValidateIf,
  ValidateBy,
  isISO8601,
} from "class-validator";
import { Priority, Status } from "@prisma/client";
// Tolak tanggal kalender fiktif dan waktu tanpa zona.
export function validDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-](0\d|1[0-4]):[0-5]\d)$/.test(
      value,
    ) &&
    isISO8601(value, { strict: true }) &&
    Number.isFinite(Date.parse(value))
  );
}
class Fields {
  @IsOptional() @IsString() @MaxLength(100) course?: string | null;
  @IsOptional() @IsString() @MaxLength(1000) description?: string | null;
  @IsOptional()
  @ValidateBy({ name: "deadline", validator: { validate: validDate } })
  dueDate?: string | null;
  @ValidateIf((_, v) => v !== undefined) @IsEnum(Priority) priority?: Priority;
  @ValidateIf((_, v) => v !== undefined) @IsEnum(Status) status?: Status;
}
const trim = () =>
  Transform(({ value }) => (typeof value === "string" ? value.trim() : value));
export class CreateTask extends Fields {
  @trim() @IsString() @Length(1, 200) title!: string;
}
export class EditTask extends Fields {
  @ValidateIf((_, v) => v !== undefined)
  @trim()
  @IsString()
  @Length(1, 200)
  title?: string;
}
