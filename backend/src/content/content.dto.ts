import { Type } from "class-transformer";
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  Max,
  ValidateNested,
} from "class-validator";
import { ContentItemType } from "../generated/prisma/client.js";

export class CreateContentItemDto {
  @IsEnum(ContentItemType)
  type!: ContentItemType;

  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsInt()
  @Min(0)
  position!: number;

  @IsObject()
  payload!: Record<string, unknown>;
}

export class UpdateDraftVersionDto {
  @IsInt()
  @Min(1)
  lockVersion!: number;

  @IsObject()
  payload!: Record<string, unknown>;
}

export class ReorderItemDto {
  @IsUUID()
  id!: string;

  @IsInt()
  @Min(0)
  position!: number;
}

export class ReorderContentItemsDto {
  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReorderItemDto)
  items!: ReorderItemDto[];
}

export class QuranSourceManifestDto {
  @IsString()
  @MaxLength(160)
  sourceKey!: string;

  @IsString()
  @MaxLength(240)
  name!: string;

  @IsString()
  @MaxLength(240)
  edition!: string;

  @IsString()
  @MaxLength(120)
  riwayah!: string;

  @IsString()
  @MaxLength(500)
  approvalRef!: string;

  @IsString()
  checksum!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => QuranVerseManifestDto)
  verses!: QuranVerseManifestDto[];
}

export class QuranVerseManifestDto {
  @IsInt()
  @Min(1)
  @Max(114)
  surahNo!: number;

  @IsString()
  @MaxLength(100)
  surahNameAr!: string;

  @IsInt()
  @Min(1)
  @Max(286)
  ayahNo!: number;

  @IsString()
  text!: string;

  @IsString()
  textSha256!: string;
}

export class ApproveContentDto {
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  comment?: string;
}

export class RejectContentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  comment!: string;
}

export class AudioUploadDto {
  @IsUUID()
  reciterId!: string;

  @IsString()
  @MaxLength(500)
  source!: string;

  @IsString()
  @MaxLength(500)
  rightsRef!: string;
}
