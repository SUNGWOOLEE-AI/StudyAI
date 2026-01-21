import { useState, useEffect } from 'react';
import { TextInput, Button, Stack, Group, Text, SegmentedControl, PinInput, Alert } from '@mantine/core';
import { IconMail, IconPhone, IconCheck, IconAlertCircle } from '@tabler/icons-react';
import client from '../../api/client';

interface OtpVerificationProps {
    purpose: 'register' | 'guest' | 'reset';
    onVerified: (target: string, verificationId: string) => void;
    disabled?: boolean;
}

export function OtpVerification({ purpose, onVerified, disabled }: OtpVerificationProps) {
    const [type, setType] = useState<'email' | 'sms'>('email');
    const [target, setTarget] = useState('');
    const [code, setCode] = useState('');
    const [step, setStep] = useState<'input' | 'verify' | 'done'>('input');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [countdown, setCountdown] = useState(0);
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    const formatCountdown = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const handleSendCode = async () => {
        if (!target.trim()) {
            setError(type === 'email' ? '이메일을 입력해주세요.' : '전화번호를 입력해주세요.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const res = await client.post('/verification/send', {
                target: target.trim(),
                type,
                purpose
            });

            if (res.data.success) {
                setStep('verify');
                setCountdown(res.data.expiresIn || 300);
                setMessage(res.data.message);
            } else {
                setError(res.data.message);
            }
        } catch (err: any) {
            setError(err.response?.data?.message || '인증번호 발송에 실패했습니다.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyCode = async () => {
        if (code.length !== 6) {
            setError('6자리 인증번호를 입력해주세요.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const res = await client.post('/verification/confirm', {
                target: target.trim(),
                code,
                purpose
            });

            if (res.data.success) {
                setStep('done');
                onVerified(target.trim(), res.data.verificationId);
            } else {
                setError(res.data.message);
            }
        } catch (err: any) {
            setError(err.response?.data?.message || '인증에 실패했습니다.');
        } finally {
            setLoading(false);
        }
    };

    const handleResend = () => {
        setCode('');
        setStep('input');
        setError('');
    };

    if (step === 'done') {
        return (
            <Alert icon={<IconCheck size={16} />} color="green" variant="light">
                인증이 완료되었습니다.
            </Alert>
        );
    }

    return (
        <Stack gap="md">
            {error && (
                <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light">
                    {error}
                </Alert>
            )}

            {step === 'input' && (
                <>
                    <SegmentedControl
                        value={type}
                        onChange={(v) => setType(v as 'email' | 'sms')}
                        data={[
                            { label: '이메일', value: 'email' },
                            { label: '휴대폰', value: 'sms' }
                        ]}
                        fullWidth
                        disabled={disabled}
                    />

                    {type === 'email' ? (
                        <TextInput
                            label="이메일"
                            placeholder="email@example.com"
                            leftSection={<IconMail size={16} />}
                            value={target}
                            onChange={(e) => setTarget(e.target.value)}
                            disabled={disabled || loading}
                            required
                        />
                    ) : (
                        <TextInput
                            label="휴대폰 번호"
                            placeholder="010-1234-5678"
                            leftSection={<IconPhone size={16} />}
                            value={target}
                            onChange={(e) => setTarget(e.target.value)}
                            disabled={disabled || loading}
                            required
                        />
                    )}

                    <Button
                        onClick={handleSendCode}
                        loading={loading}
                        disabled={disabled || !target.trim()}
                        color="cyan"
                    >
                        인증번호 발송
                    </Button>
                </>
            )}

            {step === 'verify' && (
                <>
                    {message && (
                        <Text size="sm" c="dimmed" ta="center">
                            {message}
                        </Text>
                    )}

                    <Text size="sm" ta="center" fw={500}>
                        {type === 'email' ? target : target.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3')}
                    </Text>

                    <Stack align="center" gap="xs">
                        <Text size="sm" c="dimmed">인증번호 6자리를 입력하세요</Text>
                        <PinInput
                            length={6}
                            value={code}
                            onChange={setCode}
                            type="number"
                            size="lg"
                            disabled={loading}
                        />
                        {countdown > 0 && (
                            <Text size="sm" c={countdown < 60 ? 'red' : 'dimmed'}>
                                남은 시간: {formatCountdown(countdown)}
                            </Text>
                        )}
                    </Stack>

                    <Group grow>
                        <Button
                            variant="outline"
                            onClick={handleResend}
                            disabled={loading || countdown > 240}
                        >
                            다시 받기
                        </Button>
                        <Button
                            onClick={handleVerifyCode}
                            loading={loading}
                            disabled={code.length !== 6}
                            color="cyan"
                        >
                            인증 확인
                        </Button>
                    </Group>
                </>
            )}
        </Stack>
    );
}
