import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { AppointmentsService } from './appointments.service';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsCronService } from './appointments.cron';
import {
  AppointmentsProcessor,
  REMINDER_QUEUE,
} from './appointments.processor';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Appointment } from './entities/appointment.entity';
import { Slot } from 'src/slots/entities/slot.entity';
import { User } from 'src/users/entities/user.entity';
import { AuthModule } from 'src/auth/auth.module';
import { EmailModule } from 'src/email/email.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Appointment, Slot, User]),
    BullModule.registerQueue({ name: REMINDER_QUEUE }),
    AuthModule,
    EmailModule,
  ],
  controllers: [AppointmentsController],
  providers: [
    AppointmentsService,
    AppointmentsCronService,
    AppointmentsProcessor,
  ],
})
export class AppointmentsModule {}
