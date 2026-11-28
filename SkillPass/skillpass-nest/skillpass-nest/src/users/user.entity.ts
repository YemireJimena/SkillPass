import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from '../common/enums';
import { ExamSession } from '../exam-sessions/exam-session.entity';

// Column names follow the Lab 4 data dictionary (User table).
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('increment', { name: 'UserID' })
  userId: number;

  @Column({ name: 'FullName', type: 'varchar', length: 100 })
  fullName: string;

  @Column({ name: 'EmailAddress', type: 'varchar', length: 100, unique: true })
  emailAddress: string;

  // Not in the Lab 4 dictionary but required by the Lab 6 login flow ("Query User & Hash").
  // select:false keeps it out of normal queries; it is loaded explicitly at login only.
  @Column({ name: 'PasswordHash', type: 'varchar', length: 255, select: false })
  passwordHash: string;

  @Column({ name: 'UserRole', type: 'varchar', length: 20, default: Role.Applicant })
  userRole: Role;

  // DELETE /users/:id deactivates the account (Lab 5: "deactivate account") instead of erasing history.
  @Column({ name: 'IsActive', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'DateCreated', type: 'timestamp', precision: 3 })
  dateCreated: Date;

  @OneToMany(() => ExamSession, (session) => session.user)
  examSessions: ExamSession[];
}
