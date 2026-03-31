import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host:
        this.configService.get<string>('SMTP_HOST') || 'smtp.ethereal.email',
      port: this.configService.get<number>('SMTP_PORT') || 587,
      secure: false,
      auth: {
        user: this.configService.get<string>('SMTP_USER'),
        pass: this.configService.get<string>('SMTP_PASS'),
      },
    });
  }

  async sendAppointmentReminder(
    email: string,
    appointmentDetails: {
      providerName: string;
      startTime: Date;
      slotDuration: number;
    },
  ) {
    const { providerName, startTime, slotDuration } = appointmentDetails;

    try {
      await this.transporter.sendMail({
        from:
          this.configService.get<string>('SMTP_FROM') ||
          'noreply@appointments.com',
        to: email,
        subject: 'Appointment Reminder - 30 minutes away',
        html: `
          <h1>Appointment Reminder</h1>
          <p>Your appointment is starting in 30 minutes!</p>
          <ul>
            <li><strong>Provider:</strong> ${providerName}</li>
            <li><strong>Time:</strong> ${startTime.toLocaleString()}</li>
            <li><strong>Duration:</strong> ${slotDuration} minutes</li>
          </ul>
          <p>Please make sure to be ready on time.</p>
        `,
      });

      this.logger.log(`Reminder email sent to ${email}`);
    } catch (error) {
      this.logger.error(`Failed to send reminder email to ${email}`, error);
    }
  }
}
