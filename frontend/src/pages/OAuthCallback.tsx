import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Container, Paper, Stack, Title, Text, Loader, ThemeIcon, Alert } from '@mantine/core';
import { IconCheck, IconAlertCircle } from '@tabler/icons-react';

export function OAuthCallbackPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
    const [message, setMessage] = useState('');

    useEffect(() => {
        const token = searchParams.get('token');
        const provider = searchParams.get('provider');
        const error = searchParams.get('error');

        if (error) {
            setStatus('error');
            setMessage(decodeURIComponent(error));
            return;
        }

        if (token) {
            localStorage.setItem('token', token);

            setStatus('success');
            setMessage(`${provider ? provider.charAt(0).toUpperCase() + provider.slice(1) : 'OAuth'} 로그인 성공!`);

            setTimeout(() => {
                navigate('/upload');
            }, 1500);
        } else {
            setStatus('error');
            setMessage('로그인 처리 중 오류가 발생했습니다.');
        }
    }, [searchParams, navigate]);

    return (
        <div style={{ backgroundColor: '#F0F9FF', minHeight: '100vh', padding: '60px 0' }}>
            <Container size="sm">
                <Paper shadow="md" p={40} radius="lg" withBorder>
                    <Stack align="center" gap="lg">
                        {status === 'loading' && (
                            <>
                                <Loader size="xl" color="cyan" />
                                <Title order={3}>로그인 처리 중...</Title>
                                <Text c="dimmed">잠시만 기다려주세요.</Text>
                            </>
                        )}

                        {status === 'success' && (
                            <>
                                <ThemeIcon size={80} radius="xl" color="green" variant="light">
                                    <IconCheck size={40} />
                                </ThemeIcon>
                                <Title order={3}>{message}</Title>
                                <Text c="dimmed">곧 페이지로 이동합니다...</Text>
                            </>
                        )}

                        {status === 'error' && (
                            <>
                                <Alert
                                    icon={<IconAlertCircle size={24} />}
                                    color="red"
                                    title="로그인 실패"
                                    w="100%"
                                >
                                    {message}
                                </Alert>
                                <Text
                                    c="cyan"
                                    style={{ cursor: 'pointer', textDecoration: 'underline' }}
                                    onClick={() => navigate('/login')}
                                >
                                    로그인 페이지로 돌아가기
                                </Text>
                            </>
                        )}
                    </Stack>
                </Paper>
            </Container>
        </div>
    );
}
