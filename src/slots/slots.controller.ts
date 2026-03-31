import {
  Controller,
  Post,
  Body,
  UseGuards,
  Patch,
  Param,
  Delete,
  Get,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { SlotsService } from './slots.service';
import { CreateSlotDto } from './dto/create-slot.dto';
import { JwtAuthGuard } from 'src/auth/guards/auth.guard';
import { RolesGuard } from 'src/auth/guards/role.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { User } from 'src/users/entities/user.entity';
import { UserRole } from 'src/users/enums/role.enum';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { UpdateSlotDto } from './dto/update-slot.dto';
import { GetSlotsFilterDto } from './dto/get-slots-filter-dto';

@ApiTags('Slots')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('slots')
export class SlotsController {
  constructor(private readonly slotsService: SlotsService) {}

  @Post()
  @Roles(UserRole.PROVIDER)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Create a new slot (Provider only)' })
  @ApiResponse({ status: 201, description: 'Slot created successfully' })
  @ApiResponse({ status: 409, description: 'Slot overlaps with existing slot' })
  create(
    @Body() createSlotDto: CreateSlotDto,
    @CurrentUser() user: Omit<User, 'password'>,
  ) {
    return this.slotsService.create(createSlotDto, user);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get all slots with optional filters' })
  @ApiResponse({ status: 200, description: 'List of slots' })
  findAll(@Query() getSlotsFilterDto: GetSlotsFilterDto) {
    return this.slotsService.findAll(getSlotsFilterDto);
  }

  @Get('my-slots')
  @Roles(UserRole.PROVIDER)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({
    summary: 'Get provider own slots with booking status (Provider only)',
  })
  @ApiResponse({
    status: 200,
    description: 'List of provider slots with appointments',
  })
  findMySlots(@CurrentUser() user: Omit<User, 'password'>) {
    return this.slotsService.findMySlots(user);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get a slot by ID' })
  @ApiResponse({ status: 200, description: 'Slot details' })
  @ApiResponse({ status: 404, description: 'Slot not found' })
  findOne(@Param('id') id: string) {
    return this.slotsService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.PROVIDER)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Update a slot (Provider only, own slots)' })
  @ApiResponse({ status: 200, description: 'Slot updated' })
  @ApiResponse({ status: 404, description: 'Slot not found or not owned' })
  update(
    @Param('id') id: string,
    @Body() updateSlotDto: UpdateSlotDto,
    @CurrentUser() user: Omit<User, 'password'>,
  ) {
    return this.slotsService.update(id, updateSlotDto, user);
  }

  @Delete(':id')
  @Roles(UserRole.PROVIDER)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Delete a slot (Provider only, own slots)' })
  @ApiResponse({ status: 200, description: 'Slot deleted' })
  @ApiResponse({ status: 404, description: 'Slot not found or not owned' })
  remove(@Param('id') id: string, @CurrentUser() user: Omit<User, 'password'>) {
    return this.slotsService.remove(id, user);
  }
}
