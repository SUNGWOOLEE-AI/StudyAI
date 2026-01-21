import { useState } from 'react';
import { Container, Paper, Title, TextInput, PasswordInput, Button, Stack, Text, Anchor, Divider, Alert } from '@mantine/core';
import { IconUser, IconMail, IconLock, IconPhone, IconAlertCircle, IconCheck } from '@tabler/icons-react';
import { useNavigate, Link } from 'react-router-dom';
import client from '../api/client';
import { SocialLoginButtons } from '../components/auth/SocialLoginButtons';

export function RegisterPage() {
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!name.trim()) {
            setError('이름을 입력해주세요.');
            return;
        }

        if (!email.trim()) {
            setError('이메일을 입력해주세요.');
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
            const response = await client.post('/auth/register', {
                name,
                email,
                password,
                phone: phone || undefined,
            });

            if (response.data.accessToken) {
                localStorage.setItem('token', response.data.accessToken);
                setSuccess(true);
                setTimeout(() => {
                    navigate('/upload');
                }, 1500);
            }
        } catch (error: any) {
            setError(error.message || '회원가입에 실패했습니다.');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div style={{ backgroundColor: '#F0F9FF', minHeight: '100vh', padding: '60px 0' }}>
                <Container size="xs">
                    <Paper shadow="md" p={40} radius="lg" withBorder>
                        <Stack align="center" gap="md">
                            <IconCheck size={60} color="var(--mantine-color-green-6)" />
                            <Title order={2}>회원가입 완료!</Title>
                            <Text c="dimmed">곧 페이지로 이동합니다...</Text>
                        </Stack>
                    </Paper>
                </Container>
            </div>
        );
    }

    return (
        <div style={{ backgroundColor: '#F0F9FF', minHeight: '100vh', padding: '60px 0' }}>
            <Container size="xs">
                <Paper shadow="md" p={40} radius="lg" withBorder>
                    <Stack gap="lg">
                        <Title order={2} ta="center">회원가입</Title>
                        <Text c="dimmed" ta="center" size="sm">
                            StudyAI 계정을 생성하세요
                        </Text>

                        {error && (
                            <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light">
                                {error}
                            </Alert>
                        )}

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

                                <TextInput
                                    label="이메일"
                                    placeholder="email@example.com"
                                    leftSection={<IconMail size={16} />}
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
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

                                <TextInput
                                    label="전화번호 (선택)"
                                    placeholder="010-0000-0000"
                                    leftSection={<IconPhone size={16} />}
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    disabled={loading}
                                />

                                <Button
                                    type="submit"
                                    fullWidth
                                    color="cyan"
                                    loading={loading}
                                    mt="md"
                                >
                                    회원가입
                                </Button>
                            </Stack>
                        </form>

                        <SocialLoginButtons disabled={loading} />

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
