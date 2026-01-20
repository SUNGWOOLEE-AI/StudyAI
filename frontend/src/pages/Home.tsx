import { Container, Title, Text, Button, Group, Stack, SimpleGrid, Paper, ThemeIcon, rem, Badge } from '@mantine/core';
import { IconSearch, IconChartBar, IconSchool, IconTrophy } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { PaymentModal } from '../components/payment/PaymentModal';

const FEATURES = [
    {
        icon: IconSearch,
        title: '정밀 데이터 추출',
        description: 'PDF 생기부에서 학업 성취도, 세특, 창체 활동 등 핵심 데이터를 완벽하게 추출합니다.',
    },
    {
        icon: IconChartBar,
        title: 'AI 전문가 다각도 분석',
        description: '최신 AI 기술을 활용하여 다각도 분석 리포트를 제공합니다.',
    },
    {
        icon: IconTrophy,
        title: '정량적 스코어링',
        description: '모든 활동을 0-100점 척도로 수치화하여 객관적인 입시 경쟁력을 진단합니다.',
    },
    {
        icon: IconSchool,
        title: '맞춤형 입시 전략',
        description: '학생의 강점을 극대화할 수 있는 대학 및 학과별 최적의 지원 전략을 제안합니다.',
    },
];

export function HomePage() {
    const navigate = useNavigate();

    return (
        <div style={{ backgroundColor: '#fdfdfd' }}>
            {/* Hero Section */}
            <div style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
                padding: '120px 0',
                color: 'white',
                overflow: 'hidden',
                position: 'relative'
            }}>
                <Container>
                    <Stack gap="xl" align="center" ta="center">
                        <Badge variant="filled" color="teal" size="lg" radius="sm">AI 입시 컨설턴트</Badge>
                        <Title size={rem(52)} fw={900} style={{ lineHeight: 1.1 }}>
                            생기부 분석의 새로운 기준,<br />
                            <span style={{ color: '#20C997' }}>StudyAI</span>로 시작하세요
                        </Title>
                        <Text size="xl" c="dimmed" maw={600} style={{ whiteSpace: 'pre-line' }}>
                            {`복합한 생활기록부를 단 몇 초 만에 정밀 분석하여\n나만의 차별화된 입시 리포트와 합격 전략을 제공합니다.`}
                        </Text>
                        <Group mt="xl">
                            <Button size="xl" color="teal" onClick={() => navigate('/upload')}>
                                지금 바로 분석하기
                            </Button>
                            <Button size="xl" color="cyan" variant="light" onClick={() => navigate('/guest-upload')}>
                                비회원 무료 체험
                            </Button>
                            <Button size="xl" variant="outline" color="white" onClick={() => navigate('/sample-report')}>
                                샘플 리포트 보기
                            </Button>
                            {/* Test Payment Button */}
                            <PaymentModal />
                        </Group>
                    </Stack>
                </Container>
            </div>

            {/* Features Section */}
            <Container py={80}>
                <Title ta="center" mb={50} fw={800} size="h1">주요 서비스 특징</Title>
                <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="xl">
                    {FEATURES.map((feature, index) => (
                        <Paper key={index} p="xl" shadow="sm" radius="md" withBorder style={{ textAlign: 'center' }}>
                            <ThemeIcon size={60} radius="md" variant="light" color="teal" mb="lg">
                                <feature.icon size={30} />
                            </ThemeIcon>
                            <Text fw={700} fz="lg" mb="sm">{feature.title}</Text>
                            <Text fz="sm" c="dimmed" style={{ lineHeight: 1.6 }}>{feature.description}</Text>
                        </Paper>
                    ))}
                </SimpleGrid>
            </Container>
        </div>
    );
}
