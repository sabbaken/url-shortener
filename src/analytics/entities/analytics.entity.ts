import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Url } from '../../urls/entities/url.entity';

@Entity('url_clicks')
export class UrlClick {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  ipAddress: string;

  @Column({ nullable: true })
  userAgent: string;

  @CreateDateColumn()
  timestamp: Date;

  @ManyToOne(() => Url, (url) => url.clicks, { onDelete: 'CASCADE' })
  url: Url;
}
