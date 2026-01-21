import { TextInput, PasswordInput, Button, Container, Title, Paper, Anchor, Stack, Text, Alert } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useAuth } from '../api/auth.context';
import client from '../api/client';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useNotification } from "../hooks/useNotification";
// import { SocialLoginButtons } from '../components/auth/SocialLoginButtons';
import { IconAlertCircle } from '@tabler/icons-react';

export function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const notification = useNotification();
    const [searchParams] = useSearchParams();
    const errorParam = searchParams.get('error');

    const form = useForm({
        initialValues: {
            email: '',
            password: '',
        },
        validate: {
            email: (val) => (/^\S+@\S+$/.test(val) ? null : '올바른 이메일을 입력해주세요'),
            password: (val) => (val.length < 6 ? '비밀번호는 6자 이상이어야 합니다' : null),
        },
    });

    const handleSubmit = async (values: typeof form.values) => {
        try {
            const res = await client.post('/auth/login', values);
            if (res.data.success) {
                login(res.data.accessToken, res.data.user);
                navigate('/upload');
            }
        } catch (error) {
            console.error(error);
            notification.error("로그인 실패", "이메일 또는 비밀번호를 확인해주세요.");
        }
    };

    return (
        <div style={{ backgroundColor: '#F0F9FF', minHeight: '100vh', padding: '60px 0' }}>
            <Container size={420}>
                <Title ta="center" c="cyan.8">로그인</Title>
                <Text c="dimmed" size="sm" ta="center" mt={5}>
                    아직 계정이 없으신가요?{' '}
                    <Anchor component={Link} to="/register" c="cyan">
                        회원가입
                    </Anchor>
                </Text>

                <Paper withBorder shadow="md" p={30} mt={30} radius="md">
                    {errorParam && (
                        <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light" mb="md">
                            {decodeURIComponent(errorParam)}
                        </Alert>
                    )}

                    <form onSubmit={form.onSubmit(handleSubmit)}>
                        <Stack>
                            <TextInput
                                label="이메일"
                                placeholder="email@example.com"
                                required
                                {...form.getInputProps('email')}
                            />
                            <PasswordInput
                                label="비밀번호"
                                placeholder="비밀번호 입력"
                                required
                                {...form.getInputProps('password')}
                            />
                            <Button fullWidth mt="md" type="submit" color="cyan">
                                로그인
                            </Button>
                        </Stack>
                    </form>

                    {/* 소셜 로그인 - 추후 OAuth 설정 후 활성화 예정 */}
                    {/* <Divider my="lg" />
                    <SocialLoginButtons /> */}

                    <Text ta="center" mt="lg" size="sm">
                        <Anchor component={Link} to="/guest-upload" c="dimmed">
                            비회원으로 체험하기
                        </Anchor>
                    </Text>
                </Paper>
            </Container>
        </div>
    );
}
