import { TextInput, PasswordInput, Button, Container, Title, Paper, Group, Anchor, Stack } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useAuth } from '../api/auth.context';
import client from '../api/client';
import { useNavigate } from 'react-router-dom';
import { useNotification } from "../hooks/useNotification";

export function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const notification = useNotification();

    const form = useForm({
        initialValues: {
            email: '',
            password: '',
        },
        validate: {
            email: (val) => (/^\S+@\S+$/.test(val) ? null : 'Invalid email'),
            password: (val) => (val.length <= 6 ? 'Password should include at least 6 characters' : null),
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
        <Container size={420} my={40}>
            <Title ta="center">Welcome back!</Title>
            <Paper withBorder shadow="md" p={30} mt={30} radius="md">
                <form onSubmit={form.onSubmit(handleSubmit)}>
                    <Stack>
                        <TextInput label="Email" placeholder="you@mantine.dev" required {...form.getInputProps('email')} />
                        <PasswordInput label="Password" placeholder="Your password" required {...form.getInputProps('password')} />
                        <Button fullWidth mt="xl" type="submit">
                            Sign in
                        </Button>
                    </Stack>
                </form>
                <Group justify="space-between" mt="xl">
                    <Anchor component="button" size="sm">
                        Create account
                    </Anchor>
                </Group>
            </Paper>
        </Container>
    );
}
