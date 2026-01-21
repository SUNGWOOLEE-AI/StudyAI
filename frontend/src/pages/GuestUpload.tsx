import { useState } from 'react';
import { Container, Title, Paper, Group, Text, Progress, Stack, rem, ThemeIcon, Flex, Loader, Timeline, Button, Overlay, ScrollArea, Badge, Code, Stepper } from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { IconUpload, IconFileText, IconCheck, IconSearch, IconUserOff, IconAlertTriangle, IconX, IconShieldCheck } from '@tabler/icons-react';
import client from '../api/client';
import { useNavigate } from 'react-router-dom';
import { OtpVerification } from '../components/auth/OtpVerification';
import { ConsentModal } from '../components/consent/ConsentModal';

type Step = 'verify' | 'consent' | 'upload' | 'processing';

export function GuestUploadPage() {
    const navigate = useNavigate();
    const [currentStep, setCurrentStep] = useState<Step>('verify');
    const [verifiedTarget, setVerifiedTarget] = useState<string>('');
    const [_verificationId, setVerificationId] = useState<string>('');
    const [guestSessionId, setGuestSessionId] = useState<string>('');
    const [consentModalOpened, setConsentModalOpened] = useState(false);
    const [consentSubmitting, setConsentSubmitting] = useState(false);
    const [consentError, setConsentError] = useState<string>('');

    const [active, setActive] = useState(0);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [analysisProgress, setAnalysisProgress] = useState(0);
    const [statusMessage, setStatusMessage] = useState('');
    const [errorLogs, setErrorLogs] = useState<string[]>([]);
    const [showErrorOverlay, setShowErrorOverlay] = useState(false);
    const [detailedProgress, setDetailedProgress] = useState<{ phase: string; current: number; total: number; message: string } | null>(null);

    const handleVerified = async (target: string, verId: string) => {
        setVerifiedTarget(target);
        setVerificationId(verId);

        // 게스트 세션 생성
        try {
            const isEmail = target.includes('@');
            const response = await client.post('/guest/info', {
                studentName: '비회원',
                schoolName: '미입력',
                contactPhone: !isEmail ? target : '',
                contactEmail: isEmail ? target : '',
                verificationId: verId,
            });

            if (response.data.success) {
                setGuestSessionId(response.data.data.sessionId);
                setCurrentStep('consent');
                setConsentModalOpened(true);
            }
        } catch (error: any) {
            console.error('Guest session creation failed:', error);
        }
    };

    const handleConsentSubmit = async (consents: { type: string; isConsented: boolean; text: string }[]) => {
        setConsentSubmitting(true);
        setConsentError('');

        try {
            const response = await client.post('/consent', {
                guestSessionId,
                consents: consents.map(c => ({
                    consentType: c.type,
                    isConsented: c.isConsented,
                    consentText: c.text,
                    consentVersion: '1.0'
                }))
            });

            if (response.data.success) {
                setConsentModalOpened(false);
                setCurrentStep('upload');
            } else {
                setConsentError(response.data.message || '동의 처리 중 오류가 발생했습니다.');
            }
        } catch (error: any) {
            setConsentError(error.message || '동의 처리 중 오류가 발생했습니다.');
        } finally {
            setConsentSubmitting(false);
        }
    };

    const handleDrop = async (files: File[]) => {
        if (files.length === 0) return;
        const file = files[0];

        try {
            setCurrentStep('processing');
            setActive(1);
            setStatusMessage('서버로 생기부를 전송하고 있습니다...');

            const formData = new FormData();
            formData.append('file', file);
            formData.append('userId', guestSessionId);

            const GUEST_HEADERS = { 'Authorization': 'Bearer dummy-token' };

            const uploadRes = await client.post(`/upload?userId=${guestSessionId}`, formData, {
                headers: GUEST_HEADERS,
                onUploadProgress: (progressEvent: any) => {
                    const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
                    setUploadProgress(percent);
                }
            });

            const recordId = uploadRes.data.data.id;
            setActive(2);
            setStatusMessage('AI가 생기부 데이터를 분석 및 정제하고 있습니다...');

            const analyzeRes = await client.post(`/ai/analyze?userId=${guestSessionId}`, {
                userId: guestSessionId,
                studentRecordId: recordId,
                jobType: 'overall'
            }, { headers: GUEST_HEADERS });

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
        const GUEST_HEADERS = { 'Authorization': 'Bearer dummy-token' };
        const interval = setInterval(async () => {
            try {
                const res = await client.get(`/ai/status/${jobId}?userId=${guestSessionId}`, { headers: GUEST_HEADERS });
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
                    setAnalysisProgress(100);
                    setStatusMessage('분석 완료! 리포트로 이동합니다.');
                    setTimeout(() => navigate(`/guest-report?jobId=${jobId}`), 1000);
                } else if (job.status === 'failed') {
                    clearInterval(interval);
                    setStatusMessage(`분석 실패: ${job.errorMessage}`);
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

    const getStepperActive = () => {
        switch (currentStep) {
            case 'verify': return 0;
            case 'consent': return 1;
            case 'upload': return 2;
            case 'processing': return 3;
            default: return 0;
        }
    };

    return (
        <div style={{ backgroundColor: '#F0F9FF', minHeight: '100vh', padding: '60px 0' }}>
            <Container size="md">
                <Stack gap="xl">
                    <header style={{ textAlign: 'center' }}>
                        <Group justify="center" gap="xs" mb="xs">
                            <ThemeIcon size="lg" radius="xl" color="cyan" variant="filled"><IconUserOff /></ThemeIcon>
                            <Title order={1} size={rem(36)} fw={800} c="cyan.8">비회원 무료 체험</Title>
                        </Group>
                        <Text c="dimmed" size="lg">이메일 또는 휴대폰 인증 후 AI 생기부 분석을 즉시 체험해보세요.</Text>
                    </header>

                    <Paper shadow="md" p={40} radius="lg" withBorder style={{ borderColor: 'var(--mantine-color-cyan-3)' }}>
                        <Stepper active={getStepperActive()} color="cyan" size="sm" mb="xl">
                            <Stepper.Step label="본인 인증" icon={<IconShieldCheck size={18} />} />
                            <Stepper.Step label="동의" icon={<IconCheck size={18} />} />
                            <Stepper.Step label="업로드" icon={<IconUpload size={18} />} />
                            <Stepper.Step label="분석" icon={<IconSearch size={18} />} />
                        </Stepper>

                        {currentStep === 'verify' && (
                            <Paper p="xl" withBorder radius="lg" bg="gray.0">
                                <Stack gap="lg">
                                    <Text fw={600} size="lg" ta="center">
                                        이메일 또는 휴대폰으로 본인 인증을 진행해주세요
                                    </Text>
                                    <OtpVerification
                                        purpose="guest"
                                        onVerified={handleVerified}
                                    />
                                </Stack>
                            </Paper>
                        )}

                        {currentStep === 'consent' && (
                            <Paper p="xl" withBorder radius="lg" bg="gray.0">
                                <Stack align="center" gap="md">
                                    <ThemeIcon size={60} radius="xl" color="cyan" variant="light">
                                        <IconShieldCheck size={32} />
                                    </ThemeIcon>
                                    <Text fw={600} size="lg">개인정보 수집 및 이용 동의가 필요합니다</Text>
                                    <Text size="sm" c="dimmed" ta="center">
                                        서비스 이용을 위해 개인정보 수집 및 이용에 동의해주세요.
                                    </Text>
                                    <Button
                                        color="cyan"
                                        size="md"
                                        leftSection={<IconShieldCheck size={18} />}
                                        onClick={() => setConsentModalOpened(true)}
                                    >
                                        동의하기
                                    </Button>
                                </Stack>
                            </Paper>
                        )}

                        {currentStep === 'upload' && (
                            <Flex gap="xl" direction={{ base: 'column', sm: 'row' }}>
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
                                                {verifiedTarget} 인증 완료 및 동의가 완료되었습니다.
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
                                        <Stack align="center" gap="sm" style={{ pointerEvents: 'none', padding: '40px 0' }}>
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
                </Stack>
            </Container>

            <ConsentModal
                opened={consentModalOpened}
                onClose={() => {
                    setConsentModalOpened(false);
                    if (currentStep === 'consent') {
                        setCurrentStep('verify');
                    }
                }}
                onSubmit={handleConsentSubmit}
                loading={consentSubmitting}
                error={consentError}
            />
        </div>
    );
}
