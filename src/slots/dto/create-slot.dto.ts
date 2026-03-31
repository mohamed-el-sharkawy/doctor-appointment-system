import { IsInt, IsNotEmpty, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateSlotDto {
  @ApiProperty({
    example: '2026-04-01T10:00:00Z',
    description: 'Slot start time in ISO format',
  })
  @IsDateString()
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({ example: 30, description: 'Duration in minutes' })
  @IsInt()
  duration: number;
}
