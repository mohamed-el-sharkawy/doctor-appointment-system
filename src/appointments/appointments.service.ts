import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { Appointment, AppointmentStatus } from './entities/appointment.entity';
import { Slot } from 'src/slots/entities/slot.entity';
import { SlotStatus } from 'src/slots/enums/slot.status.enum';
import { User } from 'src/users/entities/user.entity';
import { AppointmentsCronService } from './appointments.cron';

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
    @InjectRepository(Slot)
    private readonly slotRepository: Repository<Slot>,
    private readonly appointmentsCronService: AppointmentsCronService,
  ) {}

  async book(
    createAppointmentDto: CreateAppointmentDto,
    user: Omit<User, 'password'>,
  ) {
    const { slotId } = createAppointmentDto;

    const slot = await this.slotRepository
      .createQueryBuilder('slot')
      .where('slot.id = :slotId', { slotId })
      .leftJoinAndSelect('slot.provider', 'provider')
      .getOne();

    if (!slot) {
      throw new NotFoundException('Slot not found');
    }

    if (slot.status !== SlotStatus.AVAILABLE) {
      throw new ConflictException('Slot is not available for booking');
    }

    const appointment = this.appointmentRepository.create({
      slotId,
      userId: user.id,
      providerId: slot.provider.id,
      status: AppointmentStatus.CONFIRMED,
    });

    await this.slotRepository.update(
      { id: slotId },
      { status: SlotStatus.BOOKED },
    );

    const savedAppointment = await this.appointmentRepository.save(appointment);

    await this.appointmentsCronService.scheduleReminder(slot.startTime);

    return savedAppointment;
  }

  async cancel(id: string, user: Omit<User, 'password'>) {
    const appointment = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .where('appointment.id = :id', { id })
      .andWhere('appointment.userId = :userId', { userId: user.id })
      .getOne();

    if (!appointment) {
      throw new NotFoundException(
        'Appointment not found or you do not have permission to cancel it',
      );
    }

    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new ConflictException('Appointment is already cancelled');
    }

    await this.slotRepository.update(
      { id: appointment.slotId },
      { status: SlotStatus.AVAILABLE },
    );

    appointment.status = AppointmentStatus.CANCELLED;
    return this.appointmentRepository.save(appointment);
  }

  findAll() {
    return this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoinAndSelect('appointment.slot', 'slot')
      .leftJoinAndSelect('appointment.provider', 'provider')
      .getMany();
  }

  findOne(id: string) {
    return this.appointmentRepository
      .createQueryBuilder('appointment')
      .where('appointment.id = :id', { id })
      .leftJoinAndSelect('appointment.slot', 'slot')
      .leftJoinAndSelect('appointment.provider', 'provider')
      .getOne();
  }
}
