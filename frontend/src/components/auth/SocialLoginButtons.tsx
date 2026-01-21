import { Button, Stack, Divider, Text } from '@mantine/core';
import { IconBrandGoogle, IconMessageCircle } from '@tabler/icons-react';

interface SocialLoginButtonsProps {
    disabled?: boolean;
}

const NaverIcon = () => (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
        <path d="M13.5 10.5L6.2 0H0v20h6.5V9.5L13.8 20H20V0h-6.5v10.5z" />
    </svg>
);

export function SocialLoginButtons({ disabled }: SocialLoginButtonsProps) {
    const apiBaseUrl = '/api';

    const handleGoogleLogin = () => {
        window.location.href = `${apiBaseUrl}/auth/google`;
    };

    const handleKakaoLogin = () => {
        window.location.href = `${apiBaseUrl}/auth/kakao`;
    };

    const handleNaverLogin = () => {
        window.location.href = `${apiBaseUrl}/auth/naver`;
    };

    return (
        <Stack gap="md">
            <Divider label="소셜 계정으로 로그인" labelPosition="center" />

            <Button
                variant="outline"
                color="red"
                leftSection={<IconBrandGoogle size={18} />}
                onClick={handleGoogleLogin}
                disabled={disabled}
                fullWidth
            >
                Google로 로그인
            </Button>

            <Button
                variant="filled"
                color="yellow"
                leftSection={<IconMessageCircle size={18} />}
                onClick={handleKakaoLogin}
                disabled={disabled}
                fullWidth
                styles={{
                    root: {
                        backgroundColor: '#FEE500',
                        color: '#000000',
                        '&:hover': {
                            backgroundColor: '#F5DC00',
                        },
                    },
                }}
            >
                카카오로 로그인
            </Button>

            <Button
                variant="filled"
                leftSection={<NaverIcon />}
                onClick={handleNaverLogin}
                disabled={disabled}
                fullWidth
                styles={{
                    root: {
                        backgroundColor: '#03C75A',
                        color: '#FFFFFF',
                        '&:hover': {
                            backgroundColor: '#02B150',
                        },
                    },
                }}
            >
                네이버로 로그인
            </Button>
        </Stack>
    );
}
