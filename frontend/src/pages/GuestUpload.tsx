import { useState, useEffect } from 'react';
import { Container, Title, Paper, Group, Text, Progress, Stack, rem, ThemeIcon, Flex, Loader, Timeline, Button, Overlay, ScrollArea, Badge, Code, Stepper, Divider, Anchor } from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { IconUpload, IconFileText, IconCheck, IconSearch, IconUserOff, IconAlertTriangle, IconX, IconShieldCheck, IconLock, IconMail } from '@tabler/icons-react';
import client from '../api/client';
import { useNavigate } from 'react-router-dom';
import { GuestVerificationForm } from '../components/auth/GuestVerificationForm';

type Step = 'verify' | 'upload' | 'processing';

interface VerifiedData {
    name: string;
    email: string;
    phone: string;
    verificationId: string;
}

export function GuestUploadPage() {
    const navigate = useNavigate();
    const [currentStep, setCurrentStep] = useState<Step>('verify');
    const [guestSessionId, setGuestSessionId] = useState<string>('');
    const [guestToken, setGuestToken] = useState<string>('');
    const [verifiedData, setVerifiedData] = useState<VerifiedData | null>(null);

    const [active, setActive] = useState(0);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [analysisProgress, setAnalysisProgress] = useState(0);
    const [statusMessage, setStatusMessage] = useState('');
    const [errorLogs, setErrorLogs] = useState<string[]>([]);
    const [showErrorOverlay, setShowErrorOverlay] = useState(false);
    const [detailedProgress, setDetailedProgress] = useState<{ phase: string; current: number; total: number; message: string } | null>(null);
    const [pollIntervalId, setPollIntervalId] = useState<ReturnType<typeof setInterval> | null>(null);

    // Cleanup polling interval on unmount
    useEffect(() => {
        return () => {
            if (pollIntervalId) clearInterval(pollIntervalId);
        };
    }, [pollIntervalId]);

    const handleVerified = async (data: VerifiedData) => {
        setVerifiedData(data);
        try {
            // Generate cryptographically secure session ID
            const sessionId = `guest-${crypto.randomUUID()}`;

            // Get real JWT token from backend after verification
            const res = await client.post('/guest/token', {
                sessionId,
                verificationId: data.verificationId,
            });

            if (res.data.success && res.data.token) {
                setGuestSessionId(sessionId);
                setGuestToken(res.data.token);
                setCurrentStep('upload');
            } else {
                setStatusMessage('게스트 토큰 발급 실패. 다시 시도해주세요.');
            }
        } catch (error: any) {
            console.error('Token error:', error);
            setStatusMessage('게스트 토큰 발급 실패. 다시 시도해주세요.');
        }
    };

    const handleDrop = async (files: File[]) => {
        if (files.length === 0) return;
        if (!guestToken) {
            setStatusMessage('인증이 필요합니다.');
            return;
        }

        const file = files[0];

        try {
            setCurrentStep('processing');
            setActive(1);
            setStatusMessage('서버로 생기부를 전송하고 있습니다...');

            const formData = new FormData();
            formData.append('file', file);
            formData.append('userId', guestSessionId);
            if (verifiedData) {
                formData.append('guestName', verifiedData.name);
                formData.append('guestEmail', verifiedData.email);
                formData.append('verificationId', verifiedData.verificationId);
            }

            const authHeaders = { 'Authorization': `Bearer ${guestToken}` };

            const uploadRes = await client.post('/upload', formData, {
                headers: authHeaders,
                onUploadProgress: (progressEvent: any) => {
                    const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
                    setUploadProgress(percent);
                }
            });

            const recordId = uploadRes.data.data.id;
            setActive(2);
            setStatusMessage('AI가 생기부 데이터를 분석 및 정제하고 있습니다...');

            const analyzeRes = await client.post('/ai/analyze', {
                userId: guestSessionId,
                studentRecordId: recordId,
                jobType: 'overall'
            }, { headers: authHeaders });

            const jobId = analyzeRes.data.job.id;
            pollStatus(jobId);

        } catch (error: any) {
            console.error(error);
            const msg = error.response?.data?.message || '오류가 발생했습니다.';
            setStatusMessage(msg);
            setActive(0);
            setCurrentStep('upload');
        }
    };

    const pollStatus = async (jobId: string) => {
        const authHeaders = { 'Authorization': `Bearer ${guestToken}` };
        const interval = setInterval(async () => {
            try {
                const res = await client.get(`/ai/status/${jobId}`, { headers: authHeaders });
                const job = res.data.job;

                if (job.result?.errorLogs && job.result.errorLogs.length > 0) {
                    setErrorLogs(job.result.errorLogs);
                }

                if (job.result?.progress) {
                    setDetailedProgress(job.result.progress);
                    setStatusMessage(job.result.progress.message);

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
                    setPollIntervalId(null);
                    setAnalysisProgress(100);
                    setStatusMessage('분석 완료! 리포트로 이동합니다.');
                    setTimeout(() => navigate(`/guest-report?jobId=${jobId}`), 1000);
                } else if (job.status === 'failed') {
                    clearInterval(interval);
                    setPollIntervalId(null);
                    setStatusMessage(`분석 실패: ${job.errorMessage}`);
                    if (job.result?.errorLogs && job.result.errorLogs.length > 0) {
                        setErrorLogs(job.result.errorLogs);
                        setShowErrorOverlay(true);
                    }
                }
            } catch (e) {
                clearInterval(interval);
                setPollIntervalId(null);
            }
        }, 2000);
        setPollIntervalId(interval);
    };

    const getStepperActive = () => {
        switch (currentStep) {
            case 'verify': return 0;
            case 'upload': return 1;
            case 'processing': return 2;
            default: return 0;
        }
    };

    return (
        <div style={{ backgroundColor: '#F0F9FF', minHeight: '100vh', padding: 'clamp(20px, 5vw, 60px) 0' }}>
            <Container size="md">
                <Stack gap="xl">
                    <header style={{ textAlign: 'center' }}>
                        <Group justify="center" gap="xs" mb="xs">
                            <ThemeIcon size="lg" radius="xl" color="cyan" variant="filled"><IconUserOff /></ThemeIcon>
                            <Title order={1} size={rem(36)} fw={800} c="cyan.8">비회원 무료 체험</Title>
                        </Group>
                        <Text c="dimmed" size="lg">이메일 인증 후 생기부 PDF를 업로드하면 AI가 즉시 분석해 드립니다.</Text>
                    </header>

                    <Paper shadow="md" p={{ base: 'md', sm: 40 }} radius="lg" withBorder style={{ borderColor: 'var(--mantine-color-cyan-3)' }}>
                        <Stepper active={getStepperActive()} color="cyan" size="sm" mb="xl">
                            <Stepper.Step label="인증" icon={<IconMail size={18} />} />
                            <Stepper.Step label="업로드" icon={<IconUpload size={18} />} />
                            <Stepper.Step label="분석" icon={<IconSearch size={18} />} />
                        </Stepper>

                        {currentStep === 'verify' && (
                            <Stack gap="lg">
                                <Paper p="md" bg="cyan.0" radius="md" withBorder={false}>
                                    <Group gap="xs" align="flex-start" wrap="nowrap">
                                        <ThemeIcon color="cyan" variant="light" size="sm" mt={3}><IconCheck size={14} /></ThemeIcon>
                                        <Text size="sm" c="cyan.9">
                                            이메일 인증만으로 간편하게 무료 체험을 시작할 수 있습니다.
                                        </Text>
                                    </Group>
                                </Paper>

                                <GuestVerificationForm
                                    onVerified={handleVerified}
                                    emailOnly={true}
                                />
                            </Stack>
                        )}

                        {currentStep === 'upload' && (
                            <Flex gap={{ base: 'md', sm: 'xl' }} direction={{ base: 'column', sm: 'row' }}>
                                <Stack style={{ flex: 1 }} gap="lg">
                                    <Paper p="md" bg="cyan.0" radius="md" withBorder={false}>
                                        <Group gap="xs" align="flex-start" wrap="nowrap">
                                            <ThemeIcon color="cyan" variant="light" size="sm" mt={3}><IconCheck size={14} /></ThemeIcon>
                                            <Text size="sm" c="cyan.9">
                                                AI가 정밀하게 생활기록부를 분석하여 최적화된 리포트를 생성합니다.
                                            </Text>
                                        </Group>
                                    </Paper>
                                    <Paper p="md" bg="green.0" radius="md" withBorder={false}>
                                        <Group gap="xs" align="flex-start" wrap="nowrap">
                                            <ThemeIcon color="green" variant="light" size="sm" mt={3}><IconCheck size={14} /></ThemeIcon>
                                            <Text size="sm" c="green.9">
                                                인증 완료: {verifiedData?.email}
                                            </Text>
                                        </Group>
                                    </Paper>
                                    <Paper p="md" bg="orange.0" radius="md" withBorder={false}>
                                        <Group gap="xs" align="flex-start" wrap="nowrap">
                                            <ThemeIcon color="orange" variant="light" size="sm" mt={3}><IconCheck size={14} /></ThemeIcon>
                                            <Text size="sm" c="orange.9">
                                                업로드된 파일은 분석 후 자동 삭제됩니다.
                                            </Text>
                                        </Group>
                                    </Paper>
                                </Stack>

                                <div style={{ flex: 1.5 }}>
                                    <Dropzone
                                        onDrop={handleDrop}
                                        maxSize={10 * 1024 ** 2}
                                        accept={['application/pdf']}
                                        radius="lg"
                                    >
                                        <Stack align="center" gap="sm" style={{ pointerEvents: 'none', padding: '20px 0' }}>
                                            <IconUpload size={52} stroke={1.5} color="var(--mantine-color-cyan-6)" />
                                            <Text size="xl" inline fw={700}>PDF 파일을 끌어다 놓으세요</Text>
                                            <Text size="sm" c="dimmed">또는 클릭하여 파일 선택</Text>
                                        </Stack>
                                    </Dropzone>
                                </div>
                            </Flex>
                        )}

                        {currentStep === 'processing' && (
                            <>
                                <Timeline active={active} bulletSize={24} lineWidth={2} color="cyan" style={{ marginBottom: rem(40) }}>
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

                                <Paper p="xl" withBorder radius="lg" bg="gray.0" style={{ position: 'relative' }}>
                                    <Stack align="center" gap="lg" py="xl">
                                        {active < 2 && <Loader size="lg" variant="dots" color="cyan" />}
                                        {active === 2 && <Loader size="lg" color="cyan" />}
                                        <Text fw={700} size="lg">{statusMessage}</Text>

                                        {detailedProgress && active === 2 && (
                                            <Badge size="lg" variant="light" color="cyan">
                                                {detailedProgress.phase === 'extraction' && '📦 텍스트 추출'}
                                                {detailedProgress.phase === 'info' && '👤 기본정보 추출'}
                                                {detailedProgress.phase === 'analysis' && `📊 과목 분석 (${detailedProgress.current}/${detailedProgress.total})`}
                                                {detailedProgress.phase === 'summary' && '📝 종합 평가'}
                                                {detailedProgress.phase === 'complete' && '✅ 완료'}
                                            </Badge>
                                        )}

                                        <Progress value={active === 1 ? uploadProgress : analysisProgress} animated w="100%" color="cyan" size="xl" radius="xl" />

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
                                    </Stack>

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
                            </>
                        )}
                    </Paper>

                    {/* Footer */}
                    <Paper p="xl" radius="lg" bg="white" shadow="sm" mt="xl">
                        <Stack gap="md">
                            <Group justify="center" gap="xl">
                                <Group gap="xs">
                                    <IconShieldCheck size={18} color="var(--mantine-color-cyan-6)" />
                                    <Text size="sm" c="dimmed">개인정보보호</Text>
                                </Group>
                                <Group gap="xs">
                                    <IconLock size={18} color="var(--mantine-color-cyan-6)" />
                                    <Text size="sm" c="dimmed">SSL 암호화</Text>
                                </Group>
                            </Group>

                            <Divider />

                            <Stack gap="xs" align="center">
                                <Text fw={700} size="lg" c="cyan.7">입시X</Text>
                                <Group gap="md" justify="center">
                                    <Anchor href="/privacy" size="xs" c="dimmed">개인정보처리방침</Anchor>
                                    <Text size="xs" c="dimmed">|</Text>
                                    <Anchor href="/terms" size="xs" c="dimmed">이용약관</Anchor>
                                    <Text size="xs" c="dimmed">|</Text>
                                    <Anchor href="mailto:support@ipsix.kr" size="xs" c="dimmed">문의하기</Anchor>
                                </Group>
                                <Text size="xs" c="dimmed" ta="center">
                                    상호: 입시X | 대표: 이성우
                                </Text>
                                <Text size="xs" c="dimmed" ta="center">
                                    © 2026 입시X. All rights reserved.
                                </Text>
                            </Stack>
                        </Stack>
                    </Paper>
                </Stack>
            </Container>
        </div>
    );
}
