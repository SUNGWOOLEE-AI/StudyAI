import { useState, useEffect } from 'react';
import { TextInput, Button, Stack, Group, Text, Select, PinInput, Alert, Paper } from '@mantine/core';
import { IconMail, IconPhone, IconUser, IconCheck, IconAlertCircle } from '@tabler/icons-react';
import client from '../../api/client';

interface GuestVerificationFormProps {
    onVerified: (data: { name: string; email: string; phone: string; verificationId: string }) => void;
    disabled?: boolean;
}

const CARRIERS = [
    { value: 'SKT', label: 'SKT' },
    { value: 'KT', label: 'KT' },
    { value: 'LGU', label: 'LG U+' },
    { value: 'SKT_MVNO', label: 'SKT 알뜰폰' },
    { value: 'KT_MVNO', label: 'KT 알뜰폰' },
    { value: 'LGU_MVNO', label: 'LG U+ 알뜰폰' },
];

export function GuestVerificationForm({ onVerified, disabled }: GuestVerificationFormProps) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [carrier, setCarrier] = useState<string | null>(null);

    const [verifyType, setVerifyType] = useState<'email' | 'sms' | null>(null);
    const [code, setCode] = useState('');
    const [step, setStep] = useState<'input' | 'verify' | 'done'>('input');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [countdown, setCountdown] = useState(0);
    const [message, setMessage] = useState('');

    // 이메일 유효성 검사
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    // 전화번호 유효성 검사
    const isValidPhone = /^01[0-9]{8,9}$/.test(phone.replace(/-/g, ''));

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

    const formatPhone = (value: string) => {
        const numbers = value.replace(/[^0-9]/g, '');
        if (numbers.length <= 3) return numbers;
        if (numbers.length <= 7) return `${numbers.slice(0, 3)}-${numbers.slice(3)}`;
        return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7, 11)}`;
    };

    const handlePhoneChange = (value: string) => {
        setPhone(formatPhone(value));
    };

    const handleSendEmailCode = async () => {
        if (!name.trim()) {
            setError('이름을 입력해주세요.');
            return;
        }
        if (!isValidEmail) {
            setError('유효한 이메일 주소를 입력해주세요.');
            return;
        }

        setLoading(true);
        setError('');
        setVerifyType('email');

        try {
            const res = await client.post('/verification/send', {
                target: email.trim(),
                type: 'email',
                purpose: 'guest'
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

    const handleSendSmsCode = async () => {
        if (!name.trim()) {
            setError('이름을 입력해주세요.');
            return;
        }
        if (!isValidPhone) {
            setError('유효한 전화번호를 입력해주세요.');
            return;
        }
        if (!carrier) {
            setError('통신사를 선택해주세요.');
            return;
        }

        setLoading(true);
        setError('');
        setVerifyType('sms');

        try {
            const res = await client.post('/verification/send', {
                target: phone.replace(/-/g, ''),
                type: 'sms',
                purpose: 'guest',
                carrier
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

        const target = verifyType === 'email' ? email.trim() : phone.replace(/-/g, '');

        try {
            const res = await client.post('/verification/confirm', {
                target,
                code,
                purpose: 'guest'
            });

            if (res.data.success) {
                setStep('done');
                onVerified({
                    name: name.trim(),
                    email: email.trim(),
                    phone: phone.replace(/-/g, ''),
                    verificationId: res.data.verificationId
                });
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
        setVerifyType(null);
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
                    <TextInput
                        label="이름"
                        placeholder="홍길동"
                        leftSection={<IconUser size={16} />}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        disabled={disabled || loading}
                        required
                    />

                    <Paper p="md" withBorder radius="md" bg="blue.0">
                        <Stack gap="sm">
                            <Text size="sm" fw={600} c="blue.8">이메일 인증</Text>
                            <TextInput
                                placeholder="email@example.com"
                                leftSection={<IconMail size={16} />}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={disabled || loading}
                            />
                            <Button
                                onClick={handleSendEmailCode}
                                loading={loading && verifyType === 'email'}
                                disabled={disabled || !name.trim() || !isValidEmail}
                                color="blue"
                                variant="light"
                                fullWidth
                            >
                                이메일 인증
                            </Button>
                        </Stack>
                    </Paper>

                    <Text ta="center" size="sm" c="dimmed">또는</Text>

                    <Paper p="md" withBorder radius="md" bg="green.0">
                        <Stack gap="sm">
                            <Text size="sm" fw={600} c="green.8">휴대폰 인증</Text>
                            <Group grow>
                                <TextInput
                                    placeholder="010-1234-5678"
                                    leftSection={<IconPhone size={16} />}
                                    value={phone}
                                    onChange={(e) => handlePhoneChange(e.target.value)}
                                    disabled={disabled || loading}
                                    style={{ flex: 2 }}
                                />
                                <Select
                                    placeholder="통신사"
                                    data={CARRIERS}
                                    value={carrier}
                                    onChange={setCarrier}
                                    disabled={disabled || loading}
                                    style={{ flex: 1 }}
                                />
                            </Group>
                            <Button
                                onClick={handleSendSmsCode}
                                loading={loading && verifyType === 'sms'}
                                disabled={disabled || !name.trim() || !isValidPhone || !carrier}
                                color="green"
                                variant="light"
                                fullWidth
                            >
                                인증번호 발송
                            </Button>
                        </Stack>
                    </Paper>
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
                        {verifyType === 'email' ? email : phone}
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
