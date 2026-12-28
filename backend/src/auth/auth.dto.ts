import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

const PASSWORD_POLICY = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export class RegisterDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  fullName!: string;

  @IsEmail()
  @MaxLength(320)
  email!: string;

  @IsString()
  @MaxLength(128)
  @Matches(PASSWORD_POLICY)
  password!: string;

  @IsString()
  confirmPassword!: string;
}

export class EmailDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;
}

export class LoginDto extends EmailDto {
  @IsString()
  @MaxLength(128)
  @MinLength(1)
  password!: string;
}

export class TokenDto {
  @IsString()
  @MinLength(32)
  @MaxLength(128)
  token!: string;
}

export class RefreshDto extends TokenDto {}

export class RecoveryConfirmDto extends TokenDto {
  @IsString()
  @MaxLength(128)
  @Matches(PASSWORD_POLICY)
  password!: string;
}
