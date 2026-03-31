import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateSlotDto } from './dto/create-slot.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Slot } from './entities/slot.entity';
import { Repository } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { UpdateSlotDto } from './dto/update-slot.dto';
import { GetSlotsFilterDto } from './dto/get-slots-filter-dto';

@Injectable()
export class SlotsService {
  constructor(
    @InjectRepository(Slot)
    private readonly slotRepository: Repository<Slot>,
  ) {}

  async create(createSlotDto: CreateSlotDto, provider: Omit<User, 'password'>) {
    const { startTime, duration } = createSlotDto;
    const newStart = new Date(startTime);
    const newEnd = new Date(newStart.getTime() + duration * 60000);

    const overlappingSlot = await this.slotRepository
      .createQueryBuilder('slot')
      .where('slot.providerId = :providerId', { providerId: provider.id })
      .andWhere(
        `((slot.startTime < :newEnd AND (slot.startTime + (slot.duration * interval '1 minute')) > :newStart))`,
        { newStart, newEnd },
      )
      .getOne();

    if (overlappingSlot) {
      throw new ConflictException(
        'This slot overlaps with an existing appointment for this provider.',
      );
    }

    const slot = this.slotRepository.create({
      ...createSlotDto,
      providerId: provider.id,
    });
    return await this.slotRepository.save(slot);
  }

  findAll(getSlotsFilterDto: GetSlotsFilterDto) {
    const { status, providerId } = getSlotsFilterDto;
    const query = this.slotRepository.createQueryBuilder('slot');

    if (status) {
      query.andWhere('slot.status = :status', { status });
    }

    if (providerId) {
      query.andWhere('slot.providerId = :providerId', { providerId });
    }
    return query.leftJoinAndSelect('slot.provider', 'provider').getMany();
  }

  findOne(id: string) {
    return this.slotRepository
      .createQueryBuilder('slot')
      .where('slot.id = :id', { id })
      .leftJoinAndSelect('slot.provider', 'provider')
      .getOne();
  }

  findMySlots(provider: Omit<User, 'password'>) {
    return this.slotRepository
      .createQueryBuilder('slot')
      .leftJoinAndSelect('slot.appointments', 'appointments')
      .leftJoinAndSelect('appointments.user', 'user')
      .where('slot.providerId = :providerId', { providerId: provider.id })
      .orderBy('slot.startTime', 'ASC')
      .getMany();
  }

  async update(
    id: string,
    updateSlotDto: UpdateSlotDto,
    provider: Omit<User, 'password'>,
  ) {
    const slot = await this.slotRepository
      .createQueryBuilder('slot')
      .where('slot.id = :id', { id })
      .andWhere('slot.providerId = :providerId', { providerId: provider.id })
      .getOne();

    if (!slot) {
      throw new NotFoundException('Slot not found');
    }

    const startTime = updateSlotDto.startTime || slot.startTime;
    const duration = updateSlotDto.duration || slot.duration;

    const newStart = new Date(startTime);
    const newEnd = new Date(newStart.getTime() + duration * 60000);

    const overlappingSlot = await this.slotRepository
      .createQueryBuilder('slot')
      .where('slot.id != :id', { id })
      .andWhere('slot.providerId = :providerId', { providerId: provider.id })
      .andWhere(
        `((slot.startTime < :newEnd AND (slot.startTime + (slot.duration * interval '1 minute')) > :newStart))`,
        { newStart, newEnd },
      )
      .getOne();

    if (overlappingSlot) {
      throw new ConflictException(
        'This slot overlaps with an existing appointment for this provider.',
      );
    }

    try {
      await this.slotRepository.update({ id }, updateSlotDto);
      return { updated: true };
    } catch (error) {
      throw new ConflictException(error);
    }
  }

  async remove(id: string, provider: Omit<User, 'password'>) {
    const slot = await this.slotRepository
      .createQueryBuilder('slot')
      .where('slot.id = :id', { id })
      .andWhere('slot.providerId = :providerId', { providerId: provider.id })
      .getOne();

    if (!slot) {
      throw new NotFoundException('Slot not found');
    }

    try {
      await this.slotRepository.delete({ id });
      return { deleted: true };
    } catch (error) {
      throw new ConflictException(error);
    }
  }
}
