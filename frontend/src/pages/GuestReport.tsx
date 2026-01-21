import { useEffect, useState, Component, useRef } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import {
    Container, Title, Grid, Paper, Text, Group, Badge,
    Stack, ThemeIcon, Alert, rem,
    Box, Button, SimpleGrid, Card, Loader
} from '@mantine/core';
import {
    IconBulb, IconAlertCircle, IconBook,
    IconChecks, IconDownload, IconUserOff
} from '@tabler/icons-react';
import {
    Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    ResponsiveContainer
} from 'recharts';
import { useReactToPrint } from 'react-to-print';
import client from '../api/client';

// Custom ErrorBoundary
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: Error | null }> {
    constructor(props: { children: ReactNode }) {
        super(props);
        this.state = { hasError: false, error: null };
    }
    static getDerivedStateFromError(error: Error) {
        return { hasError: true, error };
    }
    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("ErrorBoundary caught an error:", error, errorInfo);
    }
    render() {
        if (this.state.hasError) {
            return (
                <Container py={50}>
                    <Paper p="xl" radius="md" withBorder shadow="md">
                        <Stack align="center">
                            <IconAlertCircle size={48} color="red" />
                            <Title order={3}>오류 발생</Title>
                            <Text size="sm">{this.state.error?.message}</Text>
                            <Button mt="md" onClick={() => window.location.reload()}>새로고침</Button>
                        </Stack>
                    </Paper>
                </Container>
            );
        }
        return this.props.children;
    }
}

export function GuestReportPage() {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);

    // Guest Config
    const GUEST_ID = 'guest-demo-user-001';
    const GUEST_HEADERS = { 'Authorization': 'Bearer dummy-token' };

    // Print functionality
    const contentRef = useRef<HTMLDivElement>(null);
    const handlePrint = useReactToPrint({
        contentRef
    });

    useEffect(() => {
        const fetchReport = async () => {
            try {
                setLoading(true);
                // Fetch the LATEST report for this guest user
                const res = await client.get(`/ai/latest?userId=${GUEST_ID}`, { headers: GUEST_HEADERS });

                const result = (res.data && res.data.success) ? (res.data.job?.result || {}) : {};

                // Mock fallback if empty (should not happen in real execution flow)
                const mock = {
                    student_name: "비회원(체험)",
                    subject_name: "분석 과목",
                    overall_score: 0,
                    summary_comment: "데이터 분석에 실패했거나 결과가 비어있습니다.",
                };

                let rawScore = Number(result.overall_score || result.total_score || mock.overall_score);
                if (rawScore > 10) rawScore = Number((rawScore / 10).toFixed(1));

                const normalizedData = {
                    student_basic_info: result.student_basic_info || null,
                    overall_summary: result.overall_summary || "",
                    subjects: (result.subjects && result.subjects.length > 0) ? result.subjects : [
                        {
                            subject_name: result.subject_name || mock.subject_name,
                            overall_score: rawScore,
                            summary_comment: result.summary_comment || mock.summary_comment,
                            competency_scores: result.competency_scores || {},
                            sentence_analyses: result.sentence_analyses || [],
                            rewrite_suggestions: result.rewrite_suggestions || [],
                            strength_bullets: result.strength_bullets || [],
                            weakness_bullets: result.weakness_bullets || []
                        }
                    ],
                    provider: res.data?.job?.provider || "StudyAI Guest Mode",
                };
                setData(normalizedData);
            } catch (e: any) {
                console.error("Fetch Error:", e);
                alert("리포트를 가져오는 중 오류가 발생했습니다.");
            } finally {
                setLoading(false);
            }
        };
        fetchReport();
    }, []);

    if (loading) return <Container py={100} ta="center"><Stack align="center"><Loader size="xl" color="cyan" /><Text fw={800} size="lg" c="cyan.8">AI가 결과 리포트를 생성하고 있습니다...</Text></Stack></Container>;
    if (!data) return <Container py={100} ta="center"><Alert color="red" icon={<IconAlertCircle />}>리포트 정보를 불러올 수 없습니다.</Alert></Container>;

    const themeColor = "cyan"; // Use Cyan for Guest Mode to differentiate

    return (
        <ErrorBoundary>
            <style type="text/css" media="print">
                {`
                @page { size: A4; margin: 15mm; }
                .no-print { display: none !important; }
                * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                /* Each subject container becomes a new page */
                .subject-page-container {
                    page-break-before: always;
                    page-break-inside: avoid;
                    break-before: page;
                    break-inside: avoid;
                }
                .subject-page-container:first-of-type {
                    page-break-before: avoid;
                    break-before: avoid;
                }
                `}
            </style>
            <Box bg="gray.1" style={{ minHeight: '100vh', padding: '40px 0' }}>
                <Container size="xl" ref={contentRef}>
                    <Stack gap="xl">
                        <Alert color="cyan" variant="filled" icon={<IconUserOff />}>
                            현재 <strong>비회원 체험 모드</strong>로 리포트를 조회 중입니다. 이 결과는 저장되지 않습니다.
                        </Alert>
                        {/* Header */}
                        <Paper p="xl" radius="lg" shadow="sm" withBorder bg="white">
                            <Group justify="space-between" align="center">
                                <Stack gap={5}>
                                    <Group gap="xs">
                                        <Badge color={themeColor} variant="filled" size="lg">GUEST MODE</Badge>
                                        <Text size="sm" c="dimmed" fw={700}>StudyAI Lite Report</Text>
                                    </Group>
                                    <Title order={1} size={rem(32)} fw={1000} c="gray.9">
                                        {data.student_basic_info?.name || "학생"}님의 <Text span c={themeColor} inherit>성적부 분석</Text> 리포트
                                    </Title>
                                    {data.student_basic_info && (
                                        <Group gap="sm" mt={5}>
                                            <Badge variant="outline" color="gray" size="md">{data.student_basic_info.school}</Badge>
                                            <Badge variant="dot" color={themeColor} size="md">{data.student_basic_info.grade_info}</Badge>
                                            <Text size="sm" c="dimmed" fw={600}>{data.student_basic_info.attendance_summary}</Text>
                                        </Group>
                                    )}
                                </Stack>
                                <Button
                                    leftSection={<IconDownload size={20} />}
                                    color={themeColor}
                                    variant="outline"
                                    radius="md"
                                    size="md"
                                    onClick={() => handlePrint()}
                                    className="no-print"
                                >
                                    PDF 저장
                                </Button>
                            </Group>
                        </Paper>

                        <Paper p="xl" radius="lg" shadow="sm" withBorder bg="white">
                            <Stack gap="sm">
                                <Group gap="xs">
                                    <IconBulb size={24} color="var(--mantine-color-cyan-7)" />
                                    <Title order={2} size="h3" fw={900}>종합 총평</Title>
                                </Group>
                                <Text size="lg" fw={700} style={{ lineHeight: 1.8 }}>
                                    {data.overall_summary || "전반적으로 우수한 학업 태도와 탐구 열정을 보여주고 있습니다."}
                                </Text>
                            </Stack>
                        </Paper>

                        {/* Iterate over subjects */}
                        {data.subjects.map((subj: any, sIdx: number) => (
                            <Paper key={sIdx} shadow="xl" radius="lg" withBorder={false} mb="xl" className="subject-page-container" style={{ overflow: 'hidden' }}>
                                <Grid gutter={0}>
                                    <Grid.Col span={{ base: 12, md: 8 }} p="xl" bg="white" style={{ borderRight: '1px solid var(--mantine-color-gray-2)' }}>
                                        <Stack gap="xl">
                                            <Group justify="space-between">
                                                <Group gap="xs">
                                                    <ThemeIcon size="lg" radius="md" variant="light" color={themeColor}><IconBook /></ThemeIcon>
                                                    <Title order={2} size="h3" fw={900}>{subj.subject_name}</Title>
                                                </Group>
                                                <Paper px="xl" py="xs" radius="xl" bg={`${themeColor}.0`} withBorder>
                                                    <Group gap="xs">
                                                        <Text size="sm" fw={800} c={themeColor}>과목 역량 점수 :</Text>
                                                        <Text size="xl" fw={1000} c={themeColor}>{subj.overall_score}</Text>
                                                        <Text size="xs" fw={700} c="dimmed">/ 10</Text>
                                                    </Group>
                                                </Paper>
                                            </Group>

                                            <Paper p="xl" radius="lg" bg={`${themeColor}.0`} withBorder style={{ borderStyle: 'dashed' }}>
                                                <Stack gap="sm">
                                                    <Text fw={900} size="md" c={`${themeColor}.9`}>과목 핵심 평가</Text>
                                                    <Text size="md" fw={700} style={{ lineHeight: 1.7, color: 'var(--mantine-color-gray-8)' }}>
                                                        {subj.summary_comment}
                                                    </Text>
                                                </Stack>
                                            </Paper>

                                            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                                                <Card shadow="none" withBorder radius="md" p="md" bg="blue.0" style={{ borderColor: 'var(--mantine-color-blue-2)' }}>
                                                    <Badge color="blue.7" leftSection={<IconChecks size={14} />} mb="xs">추천 강점</Badge>
                                                    <Stack gap={5}>
                                                        {(subj.strength_bullets || []).map((b: string, i: number) => (
                                                            <Text key={i} size="sm" fw={700} c="blue.9">• {b}</Text>
                                                        ))}
                                                    </Stack>
                                                </Card>
                                                <Card shadow="none" withBorder radius="md" p="md" bg="red.0" style={{ borderColor: 'var(--mantine-color-red-2)' }}>
                                                    <Badge color="red.7" leftSection={<IconAlertCircle size={14} />} mb="xs">보완 제안</Badge>
                                                    <Stack gap={5}>
                                                        {(subj.weakness_bullets || []).map((b: string, i: number) => (
                                                            <Text key={i} size="sm" fw={700} c="red.9">• {b}</Text>
                                                        ))}
                                                    </Stack>
                                                </Card>
                                            </SimpleGrid>
                                        </Stack>
                                    </Grid.Col>
                                    <Grid.Col span={{ base: 12, md: 4 }} p="xl" bg="gray.0">
                                        <Stack h="100%" justify="center" align="center">
                                            <Text fw={900} size="md" c="dimmed" mb="md">과목별 5대 역량</Text>
                                            <div style={{ width: '100%', height: 280, minWidth: 250 }}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={
                                                        Object.entries(subj.competency_scores || {}).map(([key, value]) => ({
                                                            subject: key,
                                                            A: Number(value),
                                                            fullMark: 10,
                                                        }))
                                                    }>
                                                        <PolarGrid stroke="#E2E8F0" />
                                                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fontWeight: 900, fill: '#64748B' }} />
                                                        <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} axisLine={false} />
                                                        <Radar
                                                            name="Score"
                                                            dataKey="A"
                                                            stroke={`var(--mantine-color-${themeColor}-6)`}
                                                            fill={`var(--mantine-color-${themeColor}-4)`}
                                                            fillOpacity={0.5}
                                                        />
                                                    </RadarChart>
                                                </ResponsiveContainer>
                                            </div>
                                            <Badge size="lg" color={themeColor} variant="outline" mt="md" fw={900}>
                                                전공 적합성: {subj.major_alignment_level}
                                            </Badge>
                                        </Stack>
                                    </Grid.Col>
                                </Grid>
                            </Paper>
                        ))}

                        <Paper p="xl" radius="lg" withBorder shadow="md">
                            <Title order={3} ta="center">성취도 추이 및 상세 문장 분석은 정회원 리포트에서 제공됩니다.</Title>
                        </Paper>

                    </Stack>
                </Container>
            </Box>
        </ErrorBoundary>
    );
}
