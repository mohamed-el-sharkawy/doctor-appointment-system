import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  Index,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { SlotStatus } from '../enums/slot.status.enum';
import { Appointment } from '../../appointments/entities/appointment.entity';

@Entity('slots')
export class Slot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'timestamp' })
  startTime: Date;

  @Column({ type: 'int' })
  duration: number; // minutes

  @Column({
    type: 'enum',
    enum: SlotStatus,
    default: SlotStatus.AVAILABLE,
  })
  status: SlotStatus;

  @Column()
  providerId: string;

  @Index()
  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'providerId' })
  provider: User;

  @OneToMany(() => Appointment, (appointment) => appointment.slot)
  appointments: Appointment[];

  @CreateDateColumn()
  createdAt: Date;
}
