import { useEffect, useState, Component, useRef } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import {
    Container, Title, Paper, Text, Group, Badge,
    Stack, ThemeIcon, Alert, rem,
    Box, Button, Card, Loader, Grid, Divider
} from '@mantine/core';
import {
    IconBulb, IconAlertCircle, IconBook,
    IconChecks, IconDownload, IconUserOff, IconLock
} from '@tabler/icons-react';
import {
    Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    ResponsiveContainer
} from 'recharts';
import { useReactToPrint } from 'react-to-print';
import client from '../api/client';
import { PRODUCT, COLORS } from '../styles/tokens';
import { applySubjectMasking } from '../utils/content-masking';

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
                            <Text size="md">{this.state.error?.message}</Text>
                            <Button mt="md" onClick={() => window.location.reload()}>새로고침</Button>
                        </Stack>
                    </Paper>
                </Container>
            );
        }
        return this.props.children;
    }
}

// 공통 페이지 헤더 컴포넌트
function PageHeader() {
    return (
        <Box mb="sm">
            <Text size="sm" fw={700} c="cyan.7">
                {PRODUCT.name} 3.0 증거 기반 세특 분석으로, 입시 전략이 되는 학생부
            </Text>
            <Divider size="sm" color="cyan.5" mt={4} />
        </Box>
    );
}

export function GuestReportPage() {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);

    // Print functionality
    const contentRef = useRef<HTMLDivElement>(null);
    const handlePrint = useReactToPrint({
        contentRef
    });

    useEffect(() => {
        const fetchReport = async () => {
            try {
                setLoading(true);

                // URL에서 jobId 가져오기
                const urlParams = new URLSearchParams(window.location.search);
                const jobId = urlParams.get('jobId');

                // sessionStorage에서 토큰 가져오기
                const guestToken = sessionStorage.getItem('guestToken');

                if (!jobId || !guestToken) {
                    console.error('Missing jobId or guestToken');
                    alert('분석 정보를 찾을 수 없습니다. 다시 업로드해주세요.');
                    return;
                }

                const authHeaders = { 'Authorization': `Bearer ${guestToken}` };

                // jobId로 분석 결과 가져오기
                const res = await client.get(`/ai/status/${jobId}`, { headers: authHeaders });

                const job = res.data?.job;

                if (!job || job.status !== 'completed') {
                    console.error('Job not completed:', job?.status);
                    alert('분석이 아직 완료되지 않았습니다.');
                    return;
                }

                const result = job.result || {};

                // Mock fallback if empty
                const mock = {
                    student_name: "비회원(체험)",
                    subject_name: "분석 과목",
                    overall_score: 0,
                    summary_comment: "데이터 분석에 실패했거나 결과가 비어있습니다.",
                };

                let rawScore = Number(result.overall_score || result.total_score || mock.overall_score);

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
                    provider: job.provider || `${PRODUCT.name} Guest Mode`,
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

    const themeColor = COLORS.secondary;

    return (
        <ErrorBoundary>
            <style type="text/css" media="print">
                {`
                @page {
                    size: A4 portrait;
                    margin: 8mm;
                }
                .no-print { display: none !important; }
                * {
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                }
                .subject-page-container {
                    page-break-after: always;
                    page-break-inside: avoid;
                    break-after: page;
                    break-inside: avoid;
                }
                .subject-page-container:last-of-type {
                    page-break-after: avoid;
                    break-after: avoid;
                }
                .print-container {
                    width: 194mm;
                    max-width: 194mm;
                }
                @media screen and (max-width: 768px) {
                    .print-container {
                        width: 100% !important;
                        max-width: 100% !important;
                    }
                }
                `}
            </style>
            <Box bg="gray.1" style={{ minHeight: '100vh', padding: 'clamp(16px, 4vw, 40px) 0' }}>
                <Container size="md" ref={contentRef} className="print-container">
                    <Stack gap="md">
                        {/* 비회원 알림 - 인쇄시 숨김 */}
                        <Alert color="cyan" variant="filled" icon={<IconUserOff />} className="no-print">
                            현재 <strong>비회원 체험 모드</strong>로 리포트를 조회 중입니다.
                        </Alert>

                        {/* 회원가입 유도 배너 */}
                        <Alert color="orange" variant="light" icon={<IconLock size={20} />} className="no-print">
                            <Text fw={700}>일부 콘텐츠가 마스킹 처리되어 있습니다.</Text>
                            <Text size="sm">회원가입 후 결제하면 전체 분석 결과와 PDF 다운로드를 이용할 수 있습니다.</Text>
                        </Alert>

                        {/* 헤더 - 첫 페이지 */}
                        <Paper p="md" radius="lg" shadow="sm" withBorder bg="white" className="subject-page-container">
                            <Stack gap="md">
                                {/* 페이지 헤더 */}
                                <PageHeader />

                                <Group justify="space-between" align="flex-start">
                                    <Stack gap={3}>
                                        <Badge color={themeColor} variant="filled" size="lg">생기부 분석 리포트</Badge>
                                        <Title order={1} size={rem(28)} fw={1000} c="gray.9">
                                            {data.student_basic_info?.name || "학생"}님의 <Text span c={themeColor} inherit>학생부 종합 분석</Text>
                                        </Title>
                                    </Stack>
                                    <Button
                                        leftSection={<IconLock size={18} />}
                                        color="gray"
                                        variant="outline"
                                        radius="md"
                                        size="md"
                                        disabled
                                        className="no-print"
                                    >
                                        PDF (회원 전용)
                                    </Button>
                                </Group>

                                {/* 학생 기본정보 카드 */}
                                {data.student_basic_info && (
                                    <Paper p="md" radius="md" bg="gray.0" withBorder>
                                        <Grid gutter="md">
                                            <Grid.Col span={{ base: 12, sm: 6 }}>
                                                <Stack gap={8}>
                                                    <Group gap="xs">
                                                        <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 50 }}>학교</Text>
                                                        <Text size="md" fw={800} c="dark">{data.student_basic_info.school || '-'}</Text>
                                                    </Group>
                                                    <Group gap="xs">
                                                        <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 50 }}>학년</Text>
                                                        <Text size="md" fw={800} c="dark">{data.student_basic_info.grade_info || data.student_basic_info.grade || '-'}</Text>
                                                    </Group>
                                                    <Group gap="xs">
                                                        <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 50 }}>성명</Text>
                                                        <Text size="md" fw={800} c="dark">{data.student_basic_info.name || '-'}</Text>
                                                    </Group>
                                                </Stack>
                                            </Grid.Col>
                                            <Grid.Col span={{ base: 12, sm: 6 }}>
                                                <Stack gap={8}>
                                                    {data.student_basic_info.enrollment_date && (
                                                        <Group gap="xs">
                                                            <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 60 }}>입학일</Text>
                                                            <Text size="md" fw={800} c="dark">{data.student_basic_info.enrollment_date}</Text>
                                                        </Group>
                                                    )}
                                                    {data.student_basic_info.curriculum && (
                                                        <Group gap="xs">
                                                            <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 60 }}>교육과정</Text>
                                                            <Text size="md" fw={800} c="dark">{data.student_basic_info.curriculum}</Text>
                                                        </Group>
                                                    )}
                                                    {data.student_basic_info.attendance_summary && (
                                                        <Group gap="xs" align="flex-start">
                                                            <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 60 }}>출결</Text>
                                                            <Stack gap={2}>
                                                                {data.student_basic_info.attendance_summary.split(',').map((item: string, i: number) => (
                                                                    <Text key={i} size="sm" fw={700} c="dark">{item.trim()}</Text>
                                                                ))}
                                                            </Stack>
                                                        </Group>
                                                    )}
                                                </Stack>
                                            </Grid.Col>
                                        </Grid>
                                    </Paper>
                                )}

                                <Paper p="md" radius="md" bg={`${themeColor}.0`} withBorder style={{ borderStyle: 'dashed' }}>
                                    <Stack gap="xs">
                                        <Group gap="xs">
                                            <IconBulb size={22} color="var(--mantine-color-cyan-7)" />
                                            <Text fw={900} size="lg" c={`${themeColor}.9`}>종합 총평</Text>
                                        </Group>
                                        <Text size="md" fw={600} style={{ lineHeight: 1.9 }}>
                                            {data.overall_summary || "전반적으로 우수한 학업 태도와 탐구 열정을 보여주고 있습니다."}
                                        </Text>
                                    </Stack>
                                </Paper>

                                <Paper p="sm" radius="md" bg="gray.1">
                                    <Group justify="center" gap="xl">
                                        <Text size="sm" c="dimmed">분석 항목: <Text span fw={700} c="dark">{data.subjects?.length || 0}개</Text></Text>
                                        <Text size="sm" c="dimmed">생성일: <Text span fw={700} c="dark">{new Date().toLocaleDateString('ko-KR')}</Text></Text>
                                    </Group>
                                </Paper>
                            </Stack>
                        </Paper>

                        {/* 각 과목/항목별 페이지 - A4 세로 레이아웃 */}
                        {data.subjects.map((subj: any, sIdx: number) => {
                            const displaySubj = applySubjectMasking(subj);
                            return (
                            <Paper key={sIdx} shadow="md" radius="lg" withBorder bg="white" className="subject-page-container" p="md">
                                <Stack gap="sm">
                                    {/* 페이지 헤더 */}
                                    <PageHeader />

                                    {/* 과목 헤더 */}
                                    <Group justify="space-between" align="center">
                                        <Group gap="xs">
                                            <ThemeIcon size="lg" radius="md" variant="light" color={themeColor}><IconBook size={18} /></ThemeIcon>
                                            <Title order={3} size="h3" fw={900}>{subj.subject_name}</Title>
                                            {subj.category && <Badge size="sm" variant="light" color="gray">{subj.category}</Badge>}
                                            {subj.subject_type && <Badge size="sm" variant="outline" color={themeColor}>{subj.subject_type}</Badge>}
                                        </Group>
                                        <Paper px="md" py={6} radius="xl" bg={`${themeColor}.0`} withBorder>
                                            <Group gap={4}>
                                                <Text size="sm" fw={800} c={themeColor}>역량 점수:</Text>
                                                <Text size="lg" fw={1000} c={themeColor}>{subj.overall_score <= 10 ? Math.round(subj.overall_score * 10) : subj.overall_score}</Text>
                                                <Text size="sm" fw={700} c="dimmed">/ 100</Text>
                                            </Group>
                                        </Paper>
                                    </Group>

                                    {/* 총평 + 레이더 차트 가로 배치 (1:1 비율) */}
                                    <Grid gutter="md">
                                        <Grid.Col span={{ base: 12, sm: 6 }}>
                                            <Paper p="sm" radius="md" bg={`${themeColor}.0`} style={{ borderLeft: `3px solid var(--mantine-color-${themeColor}-5)`, height: '100%' }}>
                                                <Stack gap="xs">
                                                    <Text fw={800} size="sm" c={`${themeColor}.8`}>📝 항목 총평</Text>
                                                    <Text size="sm" fw={600} style={{ lineHeight: 1.8 }}>
                                                        {displaySubj.summary_comment || '분석 내용이 없습니다.'}
                                                    </Text>
                                                </Stack>
                                            </Paper>
                                        </Grid.Col>
                                        <Grid.Col span={{ base: 12, sm: 6 }}>
                                            <Paper p="sm" radius="md" bg="gray.0" style={{ height: '100%', minHeight: 180 }}>
                                                <Stack gap={4} align="center" h="100%">
                                                    <Text fw={800} size="sm" c="dimmed">3대 평가요소 분석</Text>
                                                    <Box style={{ width: '100%', flex: 1, minHeight: 130 }}>
                                                        <ResponsiveContainer width="100%" height="100%" minWidth={150} minHeight={130}>
                                                            <RadarChart cx="50%" cy="50%" outerRadius="65%" data={
                                                                Object.entries(subj.competency_scores || {}).map(([key, value]) => {
                                                                    // 10점 기준 데이터를 100점 기준으로 변환
                                                                    const score = Number(value);
                                                                    const normalizedScore = score <= 10 ? score * 10 : score;
                                                                    return {
                                                                        subject: key.replace('역량', ''),
                                                                        A: normalizedScore,
                                                                        fullMark: 100,
                                                                    };
                                                                })
                                                            }>
                                                                <PolarGrid stroke="#E2E8F0" />
                                                                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748B' }} />
                                                                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                                                <Radar
                                                                    name="Score"
                                                                    dataKey="A"
                                                                    stroke={`var(--mantine-color-${themeColor}-6)`}
                                                                    fill={`var(--mantine-color-${themeColor}-4)`}
                                                                    fillOpacity={0.6}
                                                                />
                                                            </RadarChart>
                                                        </ResponsiveContainer>
                                                    </Box>
                                                    <Badge size="sm" color={themeColor} variant="outline" fw={800}>
                                                        진로역량 정합도: {subj.major_alignment_level || '미평가'}
                                                    </Badge>
                                                </Stack>
                                            </Paper>
                                        </Grid.Col>
                                    </Grid>

                                    {/* 강점, 보완점 가로 배치 */}
                                    <Grid gutter="sm">
                                        <Grid.Col span={{ base: 12, sm: 6 }}>
                                            <Card shadow="none" withBorder radius="md" p="sm" bg="blue.0" style={{ borderColor: 'var(--mantine-color-blue-2)', height: '100%' }}>
                                                <Badge color="blue.7" size="sm" leftSection={<IconChecks size={12} />} mb={8}>강점</Badge>
                                                <Stack gap={4}>
                                                    {(displaySubj.strength_bullets || []).slice(0, 3).map((b: string, i: number) => (
                                                        <Text key={i} size="sm" fw={600} c="blue.9" style={{ lineHeight: 1.6 }}>• {b}</Text>
                                                    ))}
                                                    {(!displaySubj.strength_bullets || displaySubj.strength_bullets.length === 0) && (
                                                        <Text size="sm" c="dimmed">강점 분석 없음</Text>
                                                    )}
                                                </Stack>
                                            </Card>
                                        </Grid.Col>
                                        <Grid.Col span={{ base: 12, sm: 6 }}>
                                            <Card shadow="none" withBorder radius="md" p="sm" bg="red.0" style={{ borderColor: 'var(--mantine-color-red-2)', height: '100%' }}>
                                                <Badge color="red.7" size="sm" leftSection={<IconAlertCircle size={12} />} mb={8}>보완점</Badge>
                                                <Stack gap={4}>
                                                    {(displaySubj.weakness_bullets || []).slice(0, 3).map((b: string, i: number) => (
                                                        <Text key={i} size="sm" fw={600} c="red.9" style={{ lineHeight: 1.6 }}>• {b}</Text>
                                                    ))}
                                                    {(!displaySubj.weakness_bullets || displaySubj.weakness_bullets.length === 0) && (
                                                        <Text size="sm" c="dimmed">보완점 분석 없음</Text>
                                                    )}
                                                </Stack>
                                            </Card>
                                        </Grid.Col>
                                    </Grid>
                                </Stack>
                            </Paper>
                            );
                        })}

                    </Stack>
                </Container>
            </Box>
        </ErrorBoundary>
    );
}
