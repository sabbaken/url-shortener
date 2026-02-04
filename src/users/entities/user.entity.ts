import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Url } from '../../urls/entities/url.entity';

export enum UserPlan {
  FREE = 'FREE',
  PRO = 'PRO',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Index()
  @Column({ unique: true })
  apiKey: string;

  @Column({
    type: 'enum',
    enum: UserPlan,
    default: UserPlan.FREE,
  })
  plan: UserPlan;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Url, (url) => url.user)
  urls: Url[];
}
