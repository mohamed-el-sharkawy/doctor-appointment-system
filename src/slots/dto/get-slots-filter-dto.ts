import { IsOptional, IsEnum, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SlotStatus } from '../enums/slot.status.enum';

export class GetSlotsFilterDto {
  @ApiPropertyOptional({
    enum: SlotStatus,
    description: 'Filter by slot status',
  })
  @IsOptional()
  @IsEnum(SlotStatus)
  status?: SlotStatus;

  @ApiPropertyOptional({ description: 'Filter by provider UUID' })
  @IsOptional()
  @IsUUID()
  providerId?: string;
}
