import { Type } from "class-transformer";
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { UserRoleName, UserStatus } from "../generated/prisma/client.js";

export class ListAdminUsersQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @IsOptional()
  @IsUUID()
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class SetUserRoleDto {
  @IsEnum(UserRoleName)
  role!: UserRoleName;
}

export class SetUserStatusDto {
  @IsEnum(UserStatus)
  status!: UserStatus;
}
