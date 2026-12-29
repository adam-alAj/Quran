import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsObject, IsOptional, IsString, MaxLength } from "class-validator";

export class PatchProfileDto {
  @ApiPropertyOptional({
    type: "string",
    nullable: true,
    maxLength: 120,
    description: "Optional learner display name. Null clears the name.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  displayName?: string | null;
}

export class PatchPreferencesDto {
  @ApiProperty({
    type: "object",
    additionalProperties: true,
    description: "Values for currently supported preference keys.",
  })
  @IsObject()
  preferences!: Record<string, unknown>;
}
