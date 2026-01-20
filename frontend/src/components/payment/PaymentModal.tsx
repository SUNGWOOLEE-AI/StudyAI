import { Modal, Button, Text, Card, Stack, Badge, Code } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { IconCreditCard, IconReceipt } from '@tabler/icons-react';
import { useState } from 'react';
import { PaymentService } from '../../services/PaymentService';
import { PAYMENT_CONFIG } from '../../config/payment';

export function PaymentModal() {
    const [opened, { open, close }] = useDisclosure(false);
    const [loading, setLoading] = useState(false);

    // MOCK MODE TOGGLE: Set to true if you don't have real keys yet
    const IS_MOCK_MODE = false;

    const handlePayment = async () => {
        setLoading(true);
        console.log("[UI] Payment Button Clicked");

        try {
            // Use the Modular Service
            const response = await PaymentService.requestPayment(IS_MOCK_MODE);

            console.log("[UI] Payment Success:", response);
            alert(`✅ Payment Complete!\nID: ${response.paymentId}\nAmount: ${response.totalAmount} KRW`);
            close();
        } catch (error) {
            console.error("[UI] Payment Error:", error);
            alert(`🔥 Payment Failed:\n${error instanceof Error ? error.message : String(error)}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Button
                onClick={open}
                variant="gradient"
                gradient={{ from: 'indigo', to: 'cyan' }}
                leftSection={<IconCreditCard size={20} />}
            >
                Payment Test
            </Button>

            <Modal opened={opened} onClose={close} title="Payment Test (MVP)" centered>
                <Stack gap="md">
                    <Card shadow="sm" padding="lg" radius="md" withBorder>
                        <Stack align="center" gap="xs">
                            <Badge color="blue" variant="light">Direct Payment</Badge>
                            <Text fw={700} size="xl">{PAYMENT_CONFIG.product.name}</Text>
                            <Text size="lg" c="dimmed">
                                Price: <b style={{ color: '#228be6' }}>{PAYMENT_CONFIG.product.price.toLocaleString()} KRW</b>
                            </Text>

                            <Code block mt="sm" w="100%">
                                Mock Mode: {IS_MOCK_MODE ? "ON (No Key needed)" : "OFF (Real PortOne)"}
                            </Code>
                        </Stack>

                        <Button
                            fullWidth
                            mt="xl"
                            size="md"
                            radius="md"
                            color="blue"
                            leftSection={<IconReceipt size={20} />}
                            onClick={handlePayment}
                            loading={loading}
                        >
                            Pay 1,000 KRW
                        </Button>
                    </Card>

                    <Text size="xs" c="dimmed" ta="center">
                        * Stores: {PAYMENT_CONFIG.portone.storeId || "(Not Set)"}
                    </Text>
                </Stack>
            </Modal>
        </>
    );
}
