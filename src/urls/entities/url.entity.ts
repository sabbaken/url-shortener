import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { UrlClick } from '../../analytics/entities/analytics.entity';

@Entity('urls')
export class Url {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  originalUrl: string;

  @Index()
  @Column({ unique: true, length: 8 })
  shortCode: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.urls, { nullable: false })
  user: User;

  @OneToMany(() => UrlClick, (click) => click.url)
  clicks: UrlClick[];
}
