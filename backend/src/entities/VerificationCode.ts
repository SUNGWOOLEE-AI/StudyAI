import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

export enum VerificationType {
    EMAIL = 'email',
    SMS = 'sms'
}

export enum VerificationPurpose {
    REGISTER = 'register',      // 회원가입
    GUEST_ACCESS = 'guest',     // 비회원 인증
    PASSWORD_RESET = 'reset'    // 비밀번호 재설정
}

@Entity('verification_codes')
@Index(['target', 'purpose', 'isUsed'])
export class VerificationCode {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'enum', enum: VerificationType })
    type!: VerificationType;

    @Column({ type: 'enum', enum: VerificationPurpose })
    purpose!: VerificationPurpose;

    @Column()
    @Index()
    target!: string;  // 이메일 주소 또는 전화번호

    @Column({ length: 6 })
    code!: string;  // 6자리 인증번호

    @Column({ default: false })
    isUsed!: boolean;

    @Column({ default: false })
    isVerified!: boolean;

    @Column({ type: 'timestamp' })
    expiresAt!: Date;

    @CreateDateColumn()
    createdAt!: Date;

    @Column({ nullable: true })
    verifiedAt!: Date;

    @Column({ nullable: true })
    ipAddress!: string;

    @Column({ default: 0 })
    attemptCount!: number;  // 시도 횟수 (보안용)
}
