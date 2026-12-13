import { Transform } from "class-transformer";
import { IsString, MinLength, MaxLength } from "class-validator";
export class ParseTaskDto {
  // Pertahankan tipe asli agar angka tidak berubah menjadi teks yang lolos validasi.
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  text!: string;
}
