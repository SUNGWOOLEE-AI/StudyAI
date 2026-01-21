import { useState } from 'react';
import { Container, Paper, Title, TextInput, PasswordInput, Button, Stack, Text, Anchor, Divider, Alert, Stepper } from '@mantine/core';
import { IconUser, IconLock, IconAlertCircle, IconCheck, IconShieldCheck } from '@tabler/icons-react';
import { useNavigate, Link } from 'react-router-dom';
import client from '../api/client';
import { OtpVerification } from '../components/auth/OtpVerification';

export function RegisterPage() {
    const navigate = useNavigate();
    const [step, setStep] = useState(0); // 0: 인증, 1: 정보입력, 2: 완료
    const [verifiedTarget, setVerifiedTarget] = useState('');
    const [verificationId, setVerificationId] = useState('');

    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleVerified = (target: string, verId: string) => {
        setVerifiedTarget(target);
        setVerificationId(verId);
        setStep(1);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!name.trim()) {
            setError('이름을 입력해주세요.');
            return;
        }

        if (!password) {
            setError('비밀번호를 입력해주세요.');
            return;
        }

        if (password.length < 6) {
            setError('비밀번호는 6자 이상이어야 합니다.');
            return;
        }

        if (password !== confirmPassword) {
            setError('비밀번호가 일치하지 않습니다.');
            return;
        }

        setLoading(true);

        try {
            // 이메일인지 전화번호인지 확인
            const isEmail = verifiedTarget.includes('@');

            const response = await client.post('/auth/register', {
                name,
                email: isEmail ? verifiedTarget : undefined,
                phone: !isEmail ? verifiedTarget : undefined,
                password,
                verificationId,
            });

            if (response.data.accessToken) {
                localStorage.setItem('token', response.data.accessToken);
                setStep(2);
                setTimeout(() => {
                    navigate('/upload');
                }, 1500);
            }
        } catch (error: any) {
            setError(error.response?.data?.message || '회원가입에 실패했습니다.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ backgroundColor: '#F0F9FF', minHeight: '100vh', padding: '60px 0' }}>
            <Container size="xs">
                <Paper shadow="md" p={40} radius="lg" withBorder>
                    <Stack gap="lg">
                        <Title order={2} ta="center">회원가입</Title>
                        <Text c="dimmed" ta="center" size="sm">
                            StudyAI 계정을 생성하세요
                        </Text>

                        <Stepper active={step} size="sm">
                            <Stepper.Step label="본인 인증" icon={<IconShieldCheck size={18} />} />
                            <Stepper.Step label="정보 입력" icon={<IconUser size={18} />} />
                            <Stepper.Step label="완료" icon={<IconCheck size={18} />} />
                        </Stepper>

                        {step === 0 && (
                            <OtpVerification
                                purpose="register"
                                onVerified={handleVerified}
                            />
                        )}

                        {step === 1 && (
                            <>
                                {error && (
                                    <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light">
                                        {error}
                                    </Alert>
                                )}

                                <Alert icon={<IconCheck size={16} />} color="green" variant="light">
                                    {verifiedTarget} 인증 완료
                                </Alert>

                                <form onSubmit={handleSubmit}>
                                    <Stack gap="md">
                                        <TextInput
                                            label="이름"
                                            placeholder="홍길동"
                                            leftSection={<IconUser size={16} />}
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            required
                                            disabled={loading}
                                        />

                                        <PasswordInput
                                            label="비밀번호"
                                            placeholder="6자 이상"
                                            leftSection={<IconLock size={16} />}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                            disabled={loading}
                                        />

                                        <PasswordInput
                                            label="비밀번호 확인"
                                            placeholder="비밀번호 재입력"
                                            leftSection={<IconLock size={16} />}
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            required
                                            disabled={loading}
                                        />

                                        <Button
                                            type="submit"
                                            fullWidth
                                            color="cyan"
                                            loading={loading}
                                            mt="md"
                                        >
                                            회원가입 완료
                                        </Button>
                                    </Stack>
                                </form>
                            </>
                        )}

                        {step === 2 && (
                            <Stack align="center" gap="md">
                                <IconCheck size={60} color="var(--mantine-color-green-6)" />
                                <Title order={3}>회원가입 완료!</Title>
                                <Text c="dimmed">곧 페이지로 이동합니다...</Text>
                            </Stack>
                        )}

                        <Divider />

                        <Text ta="center" size="sm">
                            이미 계정이 있으신가요?{' '}
                            <Anchor component={Link} to="/login" c="cyan">
                                로그인
                            </Anchor>
                        </Text>
                    </Stack>
                </Paper>
            </Container>
        </div>
    );
}
