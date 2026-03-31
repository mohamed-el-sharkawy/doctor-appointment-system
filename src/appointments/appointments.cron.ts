import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appointment, AppointmentStatus } from './entities/appointment.entity';
import { Slot } from 'src/slots/entities/slot.entity';
import { SlotStatus } from 'src/slots/enums/slot.status.enum';
import { REMINDER_QUEUE, ReminderJobData } from './appointments.processor';

@Injectable()
export class AppointmentsCronService {
  private readonly logger = new Logger(AppointmentsCronService.name);

  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
    @InjectRepository(Slot)
    private readonly slotRepository: Repository<Slot>,
    @InjectQueue(REMINDER_QUEUE)
    private readonly reminderQueue: Queue<ReminderJobData>,
  ) {}

  async scheduleReminder(slotStartTime: Date) {
    const reminderTime = new Date(slotStartTime.getTime() - 30 * 60 * 1000);
    const now = new Date();
    const delay = reminderTime.getTime() - now.getTime();

    this.logger.log(
      `Scheduling reminder: slot starts at ${slotStartTime.toISOString()}, reminder at ${reminderTime.toISOString()}, delay: ${Math.round(delay / 1000)}s`,
    );

    if (delay <= 0) {
      this.logger.warn(
        `Slot starts in less than 3 minutes, skipping reminder scheduling`,
      );
      return;
    }

    const slotTimeKey = slotStartTime.toISOString();
    const jobId = `reminder-${slotTimeKey}`;

    const existingJob = await this.reminderQueue.getJob(jobId);
    if (existingJob) {
      this.logger.log(`Job ${jobId} already exists, skipping`);
      return;
    }

    await this.reminderQueue.add(
      'send-batch-reminder',
      { slotStartTime: slotTimeKey },
      {
        delay,
        jobId,
        removeOnComplete: true,
        removeOnFail: false,
      },
    );

    this.logger.log(
      `Scheduled job ${jobId} with delay ${Math.round(delay / 1000)}s`,
    );
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async markPastAppointments() {
    this.logger.debug('Checking for past appointments to update...');

    const now = new Date();

    const pastAppointments = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoinAndSelect('appointment.slot', 'slot')
      .where('appointment.status = :status', {
        status: AppointmentStatus.CONFIRMED,
      })
      .andWhere(
        `(slot.startTime + (slot.duration * interval '1 minute')) < :now`,
        { now },
      )
      .getMany();

    for (const appointment of pastAppointments) {
      appointment.status = AppointmentStatus.COMPLETED;
      await this.appointmentRepository.save(appointment);
      this.logger.log(`Marked appointment ${appointment.id} as COMPLETED`);
    }

    const expiredSlots = await this.slotRepository
      .createQueryBuilder('slot')
      .where('slot.status = :status', { status: SlotStatus.AVAILABLE })
      .andWhere(
        `(slot.startTime + (slot.duration * interval '1 minute')) < :now`,
        { now },
      )
      .getMany();

    for (const slot of expiredSlots) {
      slot.status = SlotStatus.EXPIRED;
      await this.slotRepository.save(slot);
      this.logger.log(`Marked slot ${slot.id} as EXPIRED`);
    }
  }
}
