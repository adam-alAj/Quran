import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

const PASSWORD_POLICY =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export class RegisterDto {
  @ApiProperty({ example: "Synthetic Learner" })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  fullName!: string;

  @ApiProperty({ example: "learner@example.com" })
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 128, format: "password" })
  @IsString()
  @MaxLength(128)
  @Matches(PASSWORD_POLICY)
  password!: string;

  @ApiProperty({ minLength: 8, maxLength: 128, format: "password" })
  @IsString()
  @MaxLength(128)
  confirmPassword!: string;
}

export class EmailDto {
  @ApiProperty({ example: "learner@example.com" })
  @IsEmail()
  @MaxLength(320)
  email!: string;
}

export class LoginDto extends EmailDto {
  @ApiProperty({ minLength: 1, maxLength: 128, format: "password" })
  @IsString()
  @MaxLength(128)
  @MinLength(1)
  password!: string;
}

export class TokenDto {
  @ApiProperty({ minLength: 32, maxLength: 128 })
  @IsString()
  @MinLength(32)
  @MaxLength(128)
  token!: string;
}

export class RefreshDto extends TokenDto {}

export class RecoveryConfirmDto extends TokenDto {
  @ApiProperty({ minLength: 8, maxLength: 128, format: "password" })
  @IsString()
  @MaxLength(128)
  @Matches(PASSWORD_POLICY)
  password!: string;
}

export class RecoveryFormDto extends RecoveryConfirmDto {
  @ApiProperty({ minLength: 8, maxLength: 128, format: "password" })
  @IsString()
  @MaxLength(128)
  confirmPassword!: string;
}
