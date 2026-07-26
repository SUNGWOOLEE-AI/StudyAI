import { useEffect, useState, Component, useRef } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import {
    Container, Title, Grid, Paper, Text, Group, Loader, Badge,
    Stack, ThemeIcon, Divider, Alert, rem, Progress,
    Table, Box, Button, ScrollArea, Tooltip, SimpleGrid, Card
} from '@mantine/core';
import {
    IconTarget, IconBulb, IconAlertCircle, IconFileText, IconRocket,
    IconChecks, IconPencil, IconDownload, IconReportSearch, IconBook, IconLock
} from '@tabler/icons-react';
import {
    Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    ResponsiveContainer
} from 'recharts';
import { useReactToPrint } from 'react-to-print';
import client from '../api/client';
import { useAuth } from '../api/auth.context';
import { PRODUCT, COMPANY, COLORS } from '../styles/tokens';
import { applySubjectMasking } from '../utils/content-masking';

// Custom ErrorBoundary for stable rendering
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
                            <Title order={3}>컴포넌트 렌더링 오류</Title>
                            <Text size="sm" ta="center">화면을 표시하는 중 문제가 발생했습니다.</Text>
                            <Paper p="xs" bg="red.0" withBorder style={{ width: '100%' }}>
                                <Text size="xs" fw={700} style={{ fontFamily: 'monospace' }}>
                                    {this.state.error?.message}
                                </Text>
                            </Paper>
                            <Button mt="md" onClick={() => window.location.reload()}>페이지 새로고침</Button>
                        </Stack>
                    </Paper>
                </Container>
            );
        }
        return this.props.children;
    }
}

export function ReportPage() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);
    const [isPaid, setIsPaid] = useState(false);

    // Print functionality
    const contentRef = useRef<HTMLDivElement>(null);
    const handlePrint = useReactToPrint({
        contentRef
    });

    // 결제 상태 확인
    useEffect(() => {
        const checkPayment = async () => {
            try {
                const res = await client.get('/payments/entitlement');
                setIsPaid(res.data.isPaid || false);
            } catch {
                setIsPaid(false);
            }
        };
        checkPayment();
    }, []);

    useEffect(() => {
        const fetchReport = async () => {
            try {
                setLoading(true);
                const userId = user?.id || 'da1f905b-b44b-43e5-9c83-b841a4b74bb7';
                const res = await client.get(`/ai/latest?userId=${userId}`);

                // V2.3 Fallback Mock Data
                const mock = {
                    student_name: user?.name || "홍길동",
                    subject_name: "수학 I",
                    grade: 2,
                    semester: 1,
                    record_type: "세특",
                    overall_score: 87,
                    competency_scores: { "학업역량": 90, "진로역량": 92, "공동체역량": 78 },
                    major_alignment_level: "매우 높음",
                    summary_comment: "교과 수학의 파동 함수 개념을 본인의 진로인 전기공학의 핵심 원리와 연결하여 자기주도적으로 심화 탐구한 과정이 매우 우수하게 기술되어 있습니다. 특히 어려운 수식 모델을 포기하지 않고 끝까지 분석해낸 끈기는 대학에서 요구하는 학업역량(탐구력)과 진로역량을 정성적으로 증명하기에 충분합니다.",
                    sentence_analyses: [
                        { text: "함수의 주기성을 탐구하며 파동의 원리에 흥미를 느끼고 전공과 연결함.", role: "동기", competencies: ["학업역량"], evaluation: "보통", improvement_hint: "단순한 '흥미' 보다는 어떤 구체적인 질문에서 탐구가 시작되었는지 첫 문장을 더 구체화하세요." },
                        { text: "푸리에 변환을 활용하여 복합 파동을 개별 함수로 분리해내는 시뮬레이션을 수행함.", role: "탐구과정", competencies: ["학업역량", "진로역량"], evaluation: "강점", improvement_hint: "모델링에 사용된 구체적인 수치나 알고리즘 명칭을 괄호 안에 병기하면 전문성이 강화됩니다." },
                        { text: "복잡한 수식을 포기하지 않고 끝까지 분석하여 문제를 해결함.", role: "심화", competencies: ["학업역량"], evaluation: "강점", improvement_hint: "분석 과정에서 겪은 가장 큰 난관이 무엇이었는지 한 문장 더 추가하면 완벽합니다." },
                        { text: "팀원들과 자료를 공유하며 성공적으로 발표를 마무리함.", role: "협력", competencies: ["공동체역량"], evaluation: "약점", improvement_hint: "본인이 팀 내에서 수행한 '독창적인 기여'가 무엇인지 행동 중심의 언어로 보강이 필요합니다." }
                    ],
                    rewrite_suggestions: [
                        { source: "파동의 원리에 흥미를 느껴 조사를 시작함.", improved: "전기 신호의 파동적 특성이 에너지 효율에 미치는 영향에 의문을 품고, 함수의 주기성 개념을 바탕으로 푸리에 급수의 적용 가능성을 탐구하기 시작함." },
                        { source: "팀원들과 협력하여 좋은 결과를 얻음.", improved: "자료 조사 과정에서 팀원 간 의견 차이가 발생하자, 각자의 전공 관심사에 맞춰 파트를 재배분하는 리더십을 발휘하여 분석의 전문성을 높임." }
                    ],
                    original_text: "수학I 수업 시간에 함수의 주기성을 배우며 파동의 원리에 큰 흥미를 느낌. 이를 전공 관심 분야인 전기공학과 연결하여 푸리에 변환에 대해 탐구함. 어려운 수학 논문을 포기하지 않고 분석하여 복합 파동을 개별 함수로 분리해내는 시뮬레이션을 성공적으로 수행함. 팀원들과 자료를 공유하며 발표를 잘 마무리함. 이후 전자기학의 미분 방정식에 대해서도 스스로 찾아보며 학업의 외연을 넓히는 모습을 보임.",
                    strength_bullets: ["교과 심화 탐구 역량이 매우 뛰어남", "전공 연계 활동의 논리적 흐름이 우수함"],
                    weakness_bullets: ["탐구 결과의 성찰적 기술이 다소 필요함", "팀 프로젝트 내 기여도 서술 보완 권장"]
                };

                const result = (res.data && res.data.success) ? (res.data.job?.result || {}) : {};
                // 1000점 만점 기준 (더 이상 10점 변환 불필요)
                let rawScore = Number(result.overall_score || result.total_score || mock.overall_score);

                const normalizedData = {
                    ...mock,
                    ...result,
                    student_basic_info: result.student_basic_info || null,
                    overall_summary: result.overall_summary || result.summary_comment || "",
                    subjects: (result.subjects && result.subjects.length > 0) ? result.subjects : [
                        {
                            subject_name: result.subject_name || result.subject || mock.subject_name,
                            overall_score: rawScore,
                            summary_comment: result.summary_comment || result.overall_comment || mock.summary_comment,
                            competency_scores: result.competency_scores || mock.competency_scores,
                            sentence_analyses: (result.sentence_analyses && result.sentence_analyses.length > 0) ? result.sentence_analyses : mock.sentence_analyses,
                            rewrite_suggestions: (result.rewrite_suggestions && result.rewrite_suggestions.length > 0) ? result.rewrite_suggestions : mock.rewrite_suggestions,
                            strength_bullets: result.strength_bullets || mock.strength_bullets,
                            weakness_bullets: result.weakness_bullets || mock.weakness_bullets,
                            major_alignment_level: result.major_alignment_level || mock.major_alignment_level
                        }
                    ],
                    provider: res.data?.job?.provider || "AI CONSULTANT V2.3 (Green Edition)",
                };
                setData(normalizedData);
            } catch (e: any) {
                console.error("Fetch Error:", e);
                // Handle retry or final failure here
            } finally {
                setLoading(false);
            }
        };
        fetchReport();
    }, [user]);

    if (loading) return <Container py={100} ta="center"><Stack align="center"><Loader size="xl" color="teal" /><Text fw={800} size="lg" c="teal.8">입시 전문가의 관점으로 V2.3 리포트를 생성 중입니다...</Text></Stack></Container>;
    if (!data) return <Container py={100} ta="center"><Alert color="red" icon={<IconAlertCircle />}>리포트 정보를 불러올 수 없습니다.</Alert></Container>;

    const themeColor = COLORS.primary;

    return (
        <ErrorBoundary>
            <style type="text/css" media="print">
                {`
                @page { size: A4; margin: 15mm; }
                .no-print { display: none !important; }
                /* Ensure background colors are printed */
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
                /* Header and summary on first page */
                .report-header, .report-summary {
                    page-break-after: avoid;
                    break-after: avoid;
                }
                /* Footer section on last page */
                .report-footer {
                    page-break-before: always;
                    break-before: page;
                }
                `}
            </style>
            <Box bg="gray.1" style={{ minHeight: '100vh', padding: 'clamp(16px, 4vw, 40px) 0' }}>
                <Container size="xl" ref={contentRef}>
                    <Stack gap="xl">
                        {/* New Top Layer: Header & Title */}
                        <Paper p="xl" radius="lg" shadow="sm" withBorder bg="white" className="report-header">
                            <Group justify="space-between" align="flex-start">
                                <Stack gap={5}>
                                    <Group gap="xs">
                                        <Badge color={themeColor} variant="filled" size="lg">V2.3 PREMIUM</Badge>
                                        <Text size="sm" c="dimmed" fw={700}>{PRODUCT.name} Academic Intelligence Report</Text>
                                    </Group>
                                    <Title order={1} size={rem(32)} fw={1000} c="gray.9">
                                        {data.student_basic_info?.name || data.student_name || user?.name || "학생"}님의 <Text span c={themeColor} inherit>성적부 정밀 분석</Text> 리포트
                                    </Title>
                                </Stack>
                                <Button
                                    leftSection={isPaid ? <IconDownload size={20} /> : <IconLock size={20} />}
                                    color={themeColor}
                                    variant="outline"
                                    radius="md"
                                    size="md"
                                    onClick={() => isPaid && handlePrint()}
                                    disabled={!isPaid}
                                    className="no-print"
                                >
                                    {isPaid ? 'PDF 리포트 다운로드' : 'PDF (결제 후 이용)'}
                                </Button>
                            </Group>

                            {/* 학생 기본정보 카드 */}
                            {data.student_basic_info && (
                                <Paper p="lg" radius="md" bg="gray.0" withBorder mt="sm">
                                    <Grid gutter="lg">
                                        <Grid.Col span={{ base: 12, sm: 6 }}>
                                            <Stack gap={10}>
                                                <Group gap="xs">
                                                    <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 55 }}>학교</Text>
                                                    <Text size="md" fw={800} c="dark">{data.student_basic_info.school || '-'}</Text>
                                                </Group>
                                                <Group gap="xs">
                                                    <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 55 }}>학년</Text>
                                                    <Text size="md" fw={800} c="dark">{data.student_basic_info.grade_info || data.student_basic_info.grade || '-'}</Text>
                                                </Group>
                                                <Group gap="xs">
                                                    <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 55 }}>성명</Text>
                                                    <Text size="md" fw={800} c="dark">{data.student_basic_info.name || '-'}</Text>
                                                </Group>
                                            </Stack>
                                        </Grid.Col>
                                        <Grid.Col span={{ base: 12, sm: 6 }}>
                                            <Stack gap={10}>
                                                {data.student_basic_info.enrollment_date && (
                                                    <Group gap="xs">
                                                        <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 65 }}>입학일</Text>
                                                        <Text size="md" fw={800} c="dark">{data.student_basic_info.enrollment_date}</Text>
                                                    </Group>
                                                )}
                                                {data.student_basic_info.curriculum && (
                                                    <Group gap="xs">
                                                        <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 65 }}>교육과정</Text>
                                                        <Text size="md" fw={800} c="dark">{data.student_basic_info.curriculum}</Text>
                                                    </Group>
                                                )}
                                                {data.student_basic_info.attendance_summary && (
                                                    <Group gap="xs" align="flex-start">
                                                        <Text size="sm" c="dimmed" fw={600} style={{ minWidth: 65 }}>출결</Text>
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
                        </Paper>

                        {/* Overall Summary Card */}
                        <Paper p="xl" radius="lg" shadow="sm" withBorder bg="white" className="report-summary">
                            <Stack gap="sm">
                                <Group gap="xs">
                                    <IconBulb size={24} color={`var(--mantine-color-${themeColor}-7)`} />
                                    <Title order={2} size="h3" fw={900}>종합 분석 총평</Title>
                                </Group>
                                <Text size="lg" fw={700} style={{ lineHeight: 1.8 }}>
                                    {data.overall_summary || data.summary_comment}
                                </Text>
                            </Stack>
                        </Paper>

                        {/* 미결제 안내 배너 */}
                        {!isPaid && (
                            <Alert color="orange" variant="light" icon={<IconLock size={20} />} className="no-print">
                                <Text fw={700}>일부 콘텐츠가 마스킹 처리되어 있습니다.</Text>
                                <Text size="sm">결제를 완료하면 전체 분석 결과와 PDF 다운로드를 이용할 수 있습니다.</Text>
                            </Alert>
                        )}

                        {/* Subject Iteration */}
                        {data.subjects.map((subj: any, sIdx: number) => {
                            const displaySubj = isPaid ? subj : applySubjectMasking(subj);
                            return (
                            <Paper key={sIdx} shadow="xl" radius="lg" withBorder={false} mb="xl" className="subject-page-container" style={{ overflow: 'hidden' }}>
                                <Grid gutter={0}>
                                    <Grid.Col span={{ base: 12, md: 8 }} p={{ base: 'md', sm: 'xl' }} bg="white" style={{ borderRight: '1px solid var(--mantine-color-gray-2)' }}>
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
                                                        <Text size="xs" fw={700} c="dimmed">/ 100</Text>
                                                    </Group>
                                                </Paper>
                                            </Group>

                                            <Paper p="xl" radius="lg" bg={`${themeColor}.0`} withBorder style={{ borderStyle: 'dashed' }}>
                                                <Stack gap="sm">
                                                    <Text fw={900} size="md" c={`${themeColor}.9`}>과목 핵심 평가</Text>
                                                    <Text size="md" fw={700} style={{ lineHeight: 1.7, color: 'var(--mantine-color-gray-8)' }}>
                                                        {displaySubj.summary_comment}
                                                    </Text>
                                                </Stack>
                                            </Paper>

                                            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                                                <Card shadow="none" withBorder radius="md" p="md" bg="blue.0" style={{ borderColor: 'var(--mantine-color-blue-2)' }}>
                                                    <Badge color="blue.7" leftSection={<IconChecks size={14} />} mb="xs">추천 강점</Badge>
                                                    <Stack gap={5}>
                                                        {(displaySubj.strength_bullets || []).map((b: string, i: number) => (
                                                            <Text key={i} size="sm" fw={700} c="blue.9">• {b}</Text>
                                                        ))}
                                                    </Stack>
                                                </Card>
                                                <Card shadow="none" withBorder radius="md" p="md" bg="red.0" style={{ borderColor: 'var(--mantine-color-red-2)' }}>
                                                    <Badge color="red.7" leftSection={<IconAlertCircle size={14} />} mb="xs">보안 제안</Badge>
                                                    <Stack gap={5}>
                                                        {(displaySubj.weakness_bullets || []).map((b: string, i: number) => (
                                                            <Text key={i} size="sm" fw={700} c="red.9">• {b}</Text>
                                                        ))}
                                                    </Stack>
                                                </Card>
                                            </SimpleGrid>
                                        </Stack>
                                    </Grid.Col>
                                    <Grid.Col span={{ base: 12, md: 4 }} p={{ base: 'md', sm: 'xl' }} bg="gray.0">
                                        <Stack h="100%" justify="center" align="center">
                                            <Text fw={900} size="md" c="dimmed" mb="md">항목별 3대 평가요소</Text>
                                            <div style={{ width: '100%', height: 'clamp(200px, 40vw, 320px)' }}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={
                                                        Object.entries(subj.competency_scores || {}).map(([key, value]) => ({
                                                            subject: key,
                                                            A: Number(value),
                                                            fullMark: 100,
                                                        }))
                                                    }>
                                                        <PolarGrid stroke="#E2E8F0" />
                                                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 13, fontWeight: 900, fill: '#64748B' }} />
                                                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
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

                                <Paper p="xl" radius={0} withBorder bg="white">
                                    <Group mb="md">
                                        <ThemeIcon color={themeColor} size="md" variant="light"><IconReportSearch size={20} /></ThemeIcon>
                                        <Text fw={900} size="md">과목 문장별 정밀 진단</Text>
                                    </Group>
                                    <ScrollArea>
                                        <Table verticalSpacing="md" horizontalSpacing="md" withRowBorders style={{ minWidth: 500 }}>
                                            <Table.Thead bg="gray.0">
                                                <Table.Tr>
                                                    <Table.Th style={{ minWidth: 200 }}><Text fw={900} size="sm">분석 문장</Text></Table.Th>
                                                    <Table.Th><Text fw={900} size="sm">역할</Text></Table.Th>
                                                    <Table.Th><Text fw={900} size="sm">관련 역량</Text></Table.Th>
                                                    <Table.Th><Text fw={900} size="sm">평가</Text></Table.Th>
                                                    <Table.Th><Text fw={900} size="sm">개선 포인트</Text></Table.Th>
                                                </Table.Tr>
                                            </Table.Thead>
                                            <Table.Tbody>
                                                {(subj.sentence_analyses || []).map((s: any, idx: number) => (
                                                    <Table.Tr key={idx}>
                                                        <Table.Td><Text size="sm" fw={700}>"{s.text}"</Text></Table.Td>
                                                        <Table.Td><Badge variant="light" color="gray" size="sm">{s.role}</Badge></Table.Td>
                                                        <Table.Td>
                                                            <Group gap={4}>
                                                                {(s.competencies || []).map((c: string) => (<Badge key={c} variant="dot" size="sm">{c}</Badge>))}
                                                            </Group>
                                                        </Table.Td>
                                                        <Table.Td>
                                                            <Badge color={s.evaluation === '강점' ? 'green' : s.evaluation === '약점' ? 'red' : 'gray'} variant="filled" size="sm">{s.evaluation}</Badge>
                                                        </Table.Td>
                                                        <Table.Td>
                                                            <Text size="sm" c="gray.7" fw={600} style={{ lineHeight: 1.5 }}>{s.improvement_hint}</Text>
                                                        </Table.Td>
                                                    </Table.Tr>
                                                ))}
                                            </Table.Tbody>
                                        </Table>
                                    </ScrollArea>
                                </Paper>
                            </Paper>
                            );
                        })}

                        {/* Layer 3: Details & Recommendations Grid */}
                        <Grid gutter="xl" className="report-footer">
                            {/* Original Text - Now takes more space and shows all */}
                            <Grid.Col span={{ base: 12, md: 4 }}>
                                <Stack gap="md" h="100%">
                                    <Group gap="xs">
                                        <ThemeIcon color="gray" variant="light" size="md"><IconFileText size={18} /></ThemeIcon>
                                        <Title order={4} size="h5" fw={900}>분석 원문 전체 (Original)</Title>
                                    </Group>
                                    <Paper p="xl" radius="lg" bg="gray.0" withBorder shadow="inner" style={{ flexGrow: 1 }}>
                                        <ScrollArea h={400} type="always" offsetScrollbars>
                                            <Text size="md" c="gray.8" fw={700} style={{ lineHeight: 2, whiteSpace: 'pre-wrap' }}>
                                                {data.original_text}
                                            </Text>
                                        </ScrollArea>
                                    </Paper>
                                </Stack>
                            </Grid.Col>

                            {/* Competency Axis - Progress style */}
                            <Grid.Col span={{ base: 12, md: 4 }}>
                                <Stack gap="md" h="100%">
                                    <Group gap="xs">
                                        <ThemeIcon color={themeColor} variant="light" size="md"><IconTarget size={18} /></ThemeIcon>
                                        <Title order={4} size="h5" fw={900}>역량별 상세 점수</Title>
                                    </Group>
                                    <Paper p="xl" radius="lg" withBorder shadow="sm" style={{ flexGrow: 1 }}>
                                        <Stack gap="lg">
                                            {Object.entries(data.competency_scores || {}).map(([key, val]: [string, any]) => (
                                                <div key={key}>
                                                    <Group justify="space-between" mb={8}>
                                                        <Text size="sm" fw={900} c="gray.7">{key}</Text>
                                                        <Badge variant="outline" color={themeColor}>{val} / 100</Badge>
                                                    </Group>
                                                    <Tooltip label={`${val} 점`}>
                                                        <Progress
                                                            value={Number(val) * 10}
                                                            size="xl"
                                                            radius="xl"
                                                            color={themeColor}
                                                            striped
                                                            animated={false}
                                                        />
                                                    </Tooltip>
                                                </div>
                                            ))}
                                        </Stack>
                                    </Paper>
                                </Stack>
                            </Grid.Col>

                            {/* Recommended Expressions - Full view */}
                            <Grid.Col span={{ base: 12, md: 4 }}>
                                <Stack gap="md" h="100%">
                                    <Group gap="xs">
                                        <ThemeIcon color={themeColor} variant="filled" size="md"><IconPencil size={18} /></ThemeIcon>
                                        <Title order={4} size="h5" fw={950} c={themeColor}>추천 표현 (문장)</Title>
                                    </Group>
                                    <Stack gap="md" style={{ flexGrow: 1 }}>
                                        {(data.rewrite_suggestions || []).map((rw: any, idx: number) => (
                                            <Paper key={idx} p="lg" radius="lg" withBorder bg="white" shadow="sm">
                                                <Stack gap="sm">
                                                    <Badge variant="light" color="gray" size="sm">CASE {idx + 1}</Badge>
                                                    <Box>
                                                        <Text size="xs" fw={800} c="dimmed" mb={4}>[기존]</Text>
                                                        <Text size="sm" c="gray.5" style={{ textDecoration: 'line-through' }}>{rw.source || rw.source_sentence}</Text>
                                                    </Box>
                                                    <Divider variant="dashed" />
                                                    <Box>
                                                        <Text size="xs" fw={900} c={themeColor} mb={4}>[추천]</Text>
                                                        <Text size="md" fw={900} c="gray.9" style={{ lineHeight: 1.6 }}>{rw.improved || rw.improved_sentence}</Text>
                                                    </Box>
                                                </Stack>
                                            </Paper>
                                        ))}
                                        <Paper p="md" radius="md" bg={`${themeColor}.9`} c="white">
                                            <Group gap="xs" mb={5}>
                                                <IconRocket size={16} />
                                                <Text size="xs" fw={900}>NEXT STEP ADVICE</Text>
                                            </Group>
                                            <Text size="xs" style={{ lineHeight: 1.5 }} opacity={0.9} fw={600}>
                                                학업 역량을 더 증명하려면 다음 학기 심화 수학에서 미분 방정식의 응용 모델을 탐구해보세요.
                                            </Text>
                                        </Paper>
                                    </Stack>
                                </Stack>
                            </Grid.Col>
                        </Grid>
                    </Stack>

                    <Divider my={50} label={`${PRODUCT.name} Academic Intelligence Report V2.3 (Green Design)`} labelPosition="center" />
                    <Text ta="center" c="dimmed" size="xs" pb={40}>
                        본 분석 결과는 공공 가이드라인 및 과거 합격 데이터를 기반으로 생성되었으며, 최종 판단의 책임은 사용자에게 있습니다.<br />
                        {COMPANY.copyright}
                    </Text>
                </Container>
            </Box>
        </ErrorBoundary>
    );
}
