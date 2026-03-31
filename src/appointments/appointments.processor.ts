import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appointment, AppointmentStatus } from './entities/appointment.entity';
import { EmailService } from 'src/email/email.service';

export const REMINDER_QUEUE = 'appointment-reminders';

export interface ReminderJobData {
  slotStartTime: string;
}

@Processor(REMINDER_QUEUE)
export class AppointmentsProcessor {
  private readonly logger = new Logger(AppointmentsProcessor.name);

  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
    private readonly emailService: EmailService,
  ) {}

  @Process('send-batch-reminder')
  async handleBatchReminder(job: Job<ReminderJobData>) {
    const { slotStartTime } = job.data;
    const startTimeDate = new Date(slotStartTime);
    this.logger.debug(
      `Processing batch reminders for slots starting at ${slotStartTime}`,
    );

    const appointments = await this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoinAndSelect('appointment.slot', 'slot')
      .leftJoinAndSelect('appointment.user', 'user')
      .leftJoinAndSelect('appointment.provider', 'provider')
      .where('appointment.status = :status', {
        status: AppointmentStatus.CONFIRMED,
      })
      .andWhere('slot.startTime = :startTime', { startTime: startTimeDate })
      .getMany();

    if (appointments.length === 0) {
      this.logger.debug(
        `No confirmed appointments for slot time ${slotStartTime}`,
      );
      return;
    }

    this.logger.log(
      `Sending ${appointments.length} reminders for slot time ${slotStartTime}`,
    );

    const emailPromises = appointments
      .filter((apt) => apt.user?.email && apt.slot)
      .map((appointment) =>
        this.emailService
          .sendAppointmentReminder(appointment.user.email, {
            providerName: appointment.provider?.name || 'Provider',
            startTime: appointment.slot.startTime,
            slotDuration: appointment.slot.duration,
          })
          .then(() => {
            this.logger.debug(`Sent reminder to ${appointment.user.email}`);
          })
          .catch((err) => {
            this.logger.error(
              `Failed to send reminder to ${appointment.user.email}`,
              err,
            );
          }),
      );

    await Promise.all(emailPromises);
  }
}
