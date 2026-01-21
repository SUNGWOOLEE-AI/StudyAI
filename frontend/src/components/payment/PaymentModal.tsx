import { Button, Modal, Text, Stack, ThemeIcon } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { IconCreditCard, IconGift } from '@tabler/icons-react';

export function PaymentModal() {
    const [opened, { open, close }] = useDisclosure(false);

    return (
        <>
            <Button
                onClick={open}
                variant="gradient"
                gradient={{ from: 'indigo', to: 'cyan' }}
                leftSection={<IconCreditCard size={20} />}
            >
                결제
            </Button>

            <Modal opened={opened} onClose={close} title="베타 서비스 안내" centered>
                <Stack align="center" gap="md" py="md">
                    <ThemeIcon size={60} radius="xl" color="teal" variant="light">
                        <IconGift size={32} />
                    </ThemeIcon>
                    <Text size="lg" fw={600} ta="center">
                        현재는 beta version으로 무료입니다 🎉
                    </Text>
                    <Text size="sm" c="dimmed" ta="center">
                        정식 출시 시 결제 기능이 활성화됩니다.
                    </Text>
                    <Button onClick={close} color="teal" fullWidth mt="md">
                        확인
                    </Button>
                </Stack>
            </Modal>
        </>
    );
}
