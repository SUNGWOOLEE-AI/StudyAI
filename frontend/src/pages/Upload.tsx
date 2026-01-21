import { useState } from 'react';
import { Container, Title, Paper, Group, Text, Button, Progress, Stack, rem, ThemeIcon, Flex, Loader, Timeline, Overlay, ScrollArea, Badge, Code } from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { IconUpload, IconFileText, IconCheck, IconExternalLink, IconX, IconPhoto, IconSearch, IconAlertTriangle } from '@tabler/icons-react';
import client from '../api/client';
import { useAuth } from '../api/auth.context';
import { useNavigate } from 'react-router-dom';
import { useNotification } from "../hooks/useNotification";

export function UploadPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [active, setActive] = useState(0);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [analysisProgress, setAnalysisProgress] = useState(0);
    const [statusMessage, setStatusMessage] = useState('');
    const [abortController, setAbortController] = useState<AbortController | null>(null);
    const [errorLogs, setErrorLogs] = useState<string[]>([]);
    const [showErrorOverlay, setShowErrorOverlay] = useState(false);
    const [detailedProgress, setDetailedProgress] = useState<{ phase: string; current: number; total: number; message: string } | null>(null);
    const notification = useNotification();

    const handleDrop = async (files: File[]) => {
        if (files.length === 0) return;

        if (files.length === 0) return;

        const file = files[0];

        try {
            setActive(1);
            setStatusMessage('서버로 생기부를 전송하고 있습니다...');

            const formData = new FormData();
            formData.append('file', file);
            const userId = user?.id || '8b59d1f9-e52d-4d2e-8fb2-a3d4487c0ce1';
            formData.append('userId', userId);

            const controller = new AbortController();
            setAbortController(controller);

            const uploadRes = await client.post('/upload', formData, {
                signal: controller.signal,
                onUploadProgress: (progressEvent: any) => {
                    const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
                    setUploadProgress(percent);
                }
            });

            console.log('Upload Success:', uploadRes.data);
            const recordId = uploadRes.data.data.id;
            setActive(2);
            setStatusMessage('AI가 생기부 데이터를 분석 및 정제하고 있습니다...');

            const analyzeRes = await client.post('/ai/analyze', {
                userId,
                studentRecordId: recordId,
                jobType: 'overall'
            }, {
                signal: controller.signal
            });

            const jobId = analyzeRes.data.job.id;
            pollStatus(jobId);

        } catch (error: any) {
            console.error(error);
            const msg = error.response?.data?.message || '오류가 발생했습니다. 다시 시도해주세요.';
            setStatusMessage(msg);
            setActive(0);
        }
    };

    const handleCancelAnalysis = () => {
        if (abortController) {
            abortController.abort();
            setAbortController(null);
            setActive(0);
            setStatusMessage('');
            notification.warning("분석 취소", "분석이 취소되었습니다.");
        }
    };

    const pollStatus = async (jobId: string) => {
        const interval = setInterval(async () => {
            try {
                const res = await client.get(`/ai/status/${jobId}`);
                const job = res.data.job;

                // Update error logs from job result
                if (job.result?.errorLogs && job.result.errorLogs.length > 0) {
                    setErrorLogs(job.result.errorLogs);
                }

                // Update detailed progress if available
                if (job.result?.progress) {
                    setDetailedProgress(job.result.progress);
                    setStatusMessage(job.result.progress.message);

                    // Calculate progress percentage based on phase
                    const { phase, current, total } = job.result.progress;
                    let progressPercent = 0;
                    if (phase === 'extraction') progressPercent = 10;
                    else if (phase === 'info') progressPercent = 20;
                    else if (phase === 'analysis') progressPercent = 20 + Math.round((current / Math.max(total, 1)) * 60);
                    else if (phase === 'summary') progressPercent = 85;
                    else if (phase === 'complete') progressPercent = 100;

                    setAnalysisProgress(progressPercent);
                }

                if (job.status === 'completed') {
                    clearInterval(interval);
                    setAnalysisProgress(100);
                    setStatusMessage('분석이 완료되었습니다! 리포트로 이동합니다.');
                    setTimeout(() => navigate('/report'), 1500);
                } else if (job.status === 'failed') {
                    clearInterval(interval);
                    setStatusMessage(`분석 실패: ${job.errorMessage}`);
                    // Show error overlay when job fails
                    if (job.result?.errorLogs && job.result.errorLogs.length > 0) {
                        setErrorLogs(job.result.errorLogs);
                        setShowErrorOverlay(true);
                    }
                }
            } catch (e) {
                clearInterval(interval);
            }
        }, 2000);
    };

    return (
        <div style={{ backgroundColor: '#F8FAFC', minHeight: '100vh', padding: '60px 0' }}>
            <Container size="md">
                <Stack gap="xl">
                    <header style={{ textAlign: 'center' }}>
                        <Title order={1} size={rem(36)} fw={800} mb="xs">생기부 분석 시작하기</Title>
                        <Text c="dimmed" size="lg">준비하신 PDF 파일을 업로드하고 분석 모델을 선택해주세요.</Text>
                    </header>

                    <Paper shadow="md" p={40} radius="lg" withBorder>
                        <Timeline active={active} bulletSize={24} lineWidth={2} style={{ marginBottom: rem(40) }}>
                            <Timeline.Item bullet={<IconUpload size={12} />} title="파일 업로드">
                                <Text c="dimmed" size="xs">PDF 파일 선택 및 전송</Text>
                            </Timeline.Item>
                            <Timeline.Item bullet={<IconFileText size={12} />} title="데이터 추출">
                                <Text c="dimmed" size="xs">텍스트 정밀 파싱</Text>
                            </Timeline.Item>
                            <Timeline.Item bullet={<IconSearch size={12} />} title="AI 정밀 분석">
                                <Text c="dimmed" size="xs">100점 척도 경쟁력 진단</Text>
                            </Timeline.Item>
                        </Timeline>

                        <Flex gap="xl" direction={{ base: 'column', sm: 'row' }}>
                            <Stack style={{ flex: 1 }} gap="lg">
                                <Paper p="md" bg="blue.0" radius="md" withBorder={false}>
                                    <Group gap="xs" align="flex-start" wrap="nowrap">
                                        <ThemeIcon color="blue" variant="light" size="sm" mt={3}><IconCheck size={14} /></ThemeIcon>
                                        <Text size="sm" c="blue.9">생기부의 데이터는 암호화되어 안전하게 처리되며, 서비스 개선 목적으로만 사용됩니다.</Text>
                                    </Group>
                                </Paper>
                            </Stack>

                            <div style={{ flex: 1.5 }}>
                                {active === 0 ? (
                                    <Dropzone
                                        onDrop={handleDrop}
                                        maxSize={10 * 1024 ** 2}
                                        accept={['application/pdf']}
                                        radius="lg"
                                        styles={{
                                            inner: { padding: '40px 0' },
                                            root: { borderStyle: 'dashed', borderWidth: 2 }
                                        }}
                                    >
                                        <Stack align="center" gap="sm" style={{ pointerEvents: 'none' }}>
                                            <Dropzone.Accept>
                                                <IconUpload size={52} stroke={1.5} color="var(--mantine-color-blue-6)" />
                                            </Dropzone.Accept>
                                            <Dropzone.Reject>
                                                <IconX size={52} stroke={1.5} color="var(--mantine-color-red-6)" />
                                            </Dropzone.Reject>
                                            <Dropzone.Idle>
                                                <IconPhoto size={52} stroke={1.5} color="var(--mantine-color-dimmed)" />
                                            </Dropzone.Idle>

                                            <div style={{ textAlign: 'center' }}>
                                                <Text size="xl" inline fw={700}>
                                                    PDF 파일을 이곳에 끌어다 놓으세요
                                                </Text>
                                                <Text size="sm" c="dimmed" inline mt={7}>
                                                    파일을 클릭하여 직접 선택할 수도 있습니다 (최대 10MB)
                                                </Text>
                                            </div>
                                        </Stack>
                                    </Dropzone>
                                ) : (
                                    <Paper p="xl" withBorder radius="lg" bg="gray.0" style={{ position: 'relative' }}>
                                        <Stack align="center" gap="lg" py="xl">
                                            {active === 1 && <Loader size="lg" variant="dots" />}
                                            {active === 2 && <Loader size="lg" color="teal" />}
                                            <Text fw={700} size="lg">{statusMessage}</Text>

                                            {/* Detailed Progress Info */}
                                            {detailedProgress && active === 2 && (
                                                <Badge size="lg" variant="light" color="blue">
                                                    {detailedProgress.phase === 'extraction' && '📦 텍스트 추출'}
                                                    {detailedProgress.phase === 'info' && '👤 기본정보 추출'}
                                                    {detailedProgress.phase === 'analysis' && `📊 과목 분석 (${detailedProgress.current}/${detailedProgress.total})`}
                                                    {detailedProgress.phase === 'summary' && '📝 종합 평가'}
                                                    {detailedProgress.phase === 'complete' && '✅ 완료'}
                                                </Badge>
                                            )}

                                            <Progress
                                                value={active === 1 ? uploadProgress : analysisProgress}
                                                animated={active === 2}
                                                w="100%"
                                                size="xl"
                                                radius="xl"
                                            />

                                            {/* Error count badge (clickable to show overlay) */}
                                            {errorLogs.length > 0 && (
                                                <Button
                                                    variant="light"
                                                    color="orange"
                                                    size="xs"
                                                    leftSection={<IconAlertTriangle size={14} />}
                                                    onClick={() => setShowErrorOverlay(true)}
                                                >
                                                    경고 {errorLogs.length}건 발생 (클릭하여 확인)
                                                </Button>
                                            )}

                                            <Button
                                                variant="outline"
                                                color="red"
                                                size="sm"
                                                onClick={handleCancelAnalysis}
                                                mt="md"
                                            >
                                                취소
                                            </Button>
                                        </Stack>

                                        {/* Error Log Overlay */}
                                        {showErrorOverlay && (
                                            <Overlay color="#000" backgroundOpacity={0.85} blur={3} zIndex={100}>
                                                <Stack p="xl" h="100%" justify="center">
                                                    <Group justify="space-between" mb="md">
                                                        <Group gap="xs">
                                                            <IconAlertTriangle size={24} color="orange" />
                                                            <Text fw={800} size="lg" c="white">에러 로그</Text>
                                                        </Group>
                                                        <Button
                                                            variant="subtle"
                                                            color="gray"
                                                            size="xs"
                                                            onClick={() => setShowErrorOverlay(false)}
                                                        >
                                                            <IconX size={18} />
                                                        </Button>
                                                    </Group>
                                                    <ScrollArea h={200} type="auto">
                                                        <Stack gap="xs">
                                                            {errorLogs.map((log, idx) => (
                                                                <Code key={idx} block style={{ fontSize: '11px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                                                                    {log}
                                                                </Code>
                                                            ))}
                                                        </Stack>
                                                    </ScrollArea>
                                                    <Button
                                                        variant="filled"
                                                        color="gray"
                                                        size="sm"
                                                        mt="md"
                                                        onClick={() => setShowErrorOverlay(false)}
                                                    >
                                                        닫기
                                                    </Button>
                                                </Stack>
                                            </Overlay>
                                        )}
                                    </Paper>
                                )}
                            </div>
                        </Flex>
                    </Paper>

                    <Group justify="center">
                        <Button variant="subtle" color="gray" leftSection={<IconExternalLink size={16} />}>
                            분석 방법 및 가이드 보기
                        </Button>
                    </Group>
                </Stack>
            </Container>
        </div>
    );
}
