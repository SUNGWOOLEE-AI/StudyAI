import { useState } from 'react';
import { Container, Title, Paper, Group, Text, Progress, Stack, rem, ThemeIcon, Flex, Loader, Timeline } from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { IconUpload, IconFileText, IconCheck, IconSearch, IconUserOff } from '@tabler/icons-react';
import client from '../api/client';
import { useNavigate } from 'react-router-dom';

export function GuestUploadPage() {
    const navigate = useNavigate();
    const [active, setActive] = useState(0);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [analysisProgress, setAnalysisProgress] = useState(0);
    const [statusMessage, setStatusMessage] = useState('');

    // Guest Configuration
    const GUEST_ID = 'guest-demo-user-001';
    const GUEST_HEADERS = { 'Authorization': 'Bearer dummy-token' };

    const handleDrop = async (files: File[]) => {
        if (files.length === 0) return;
        const file = files[0];

        try {
            setActive(1);
            setStatusMessage('서버로 생기부를 전송하고 있습니다...');

            const formData = new FormData();
            formData.append('file', file);
            formData.append('userId', GUEST_ID);

            // Pass userId in query for middleware bypass
            const uploadRes = await client.post(`/upload?userId=${GUEST_ID}`, formData, {
                headers: GUEST_HEADERS,
                onUploadProgress: (progressEvent: any) => {
                    const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
                    setUploadProgress(percent);
                }
            });

            const recordId = uploadRes.data.data.id;
            setActive(2);
            setStatusMessage('AI가 생기부 데이터를 분석 및 정제하고 있습니다...');

            const analyzeRes = await client.post(`/ai/analyze?userId=${GUEST_ID}`, {
                userId: GUEST_ID,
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
        }
    };

    const pollStatus = async (jobId: string) => {
        const interval = setInterval(async () => {
            try {
                const res = await client.get(`/ai/status/${jobId}?userId=${GUEST_ID}`, { headers: GUEST_HEADERS });
                const job = res.data.job;

                if (job.status === 'completed') {
                    clearInterval(interval);
                    setAnalysisProgress(100);
                    setStatusMessage('분석 완료! 리포트로 이동합니다.');
                    setTimeout(() => navigate(`/guest-report?jobId=${jobId}`), 1000);
                } else if (job.status === 'failed') {
                    clearInterval(interval);
                    setStatusMessage(`분석 실패: ${job.errorMessage}`);
                } else {
                    setAnalysisProgress((prev) => (prev < 90 ? prev + 5 : prev));
                }
            } catch (e) {
                clearInterval(interval);
            }
        }, 2000);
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
                        <Text c="dimmed" size="lg">로그인 없이 AI 생기부 분석을 즉시 체험해보세요.</Text>
                    </header>

                    <Paper shadow="md" p={40} radius="lg" withBorder style={{ borderColor: 'var(--mantine-color-cyan-3)' }}>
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
                            </Stack>

                            <div style={{ flex: 1.5 }}>
                                {active === 0 ? (
                                    <Dropzone
                                        onDrop={handleDrop}
                                        maxSize={10 * 1024 ** 2}
                                        accept={['application/pdf']}
                                        radius="lg"
                                    >
                                        <Stack align="center" gap="sm" style={{ pointerEvents: 'none', padding: '40px 0' }}>
                                            <IconUpload size={52} stroke={1.5} color="var(--mantine-color-cyan-6)" />
                                            <Text size="xl" inline fw={700}>PDF 파일을 끌어다 놓으세요</Text>
                                        </Stack>
                                    </Dropzone>
                                ) : (
                                    <Paper p="xl" withBorder radius="lg" bg="gray.0">
                                        <Stack align="center" gap="lg" py="xl">
                                            {active < 2 && <Loader size="lg" variant="dots" color="cyan" />}
                                            {active === 2 && <Loader size="lg" color="cyan" />}
                                            <Text fw={700} size="lg">{statusMessage}</Text>
                                            <Progress value={active === 1 ? uploadProgress : analysisProgress} animated w="100%" color="cyan" />
                                        </Stack>
                                    </Paper>
                                )}
                            </div>
                        </Flex>
                    </Paper>
                </Stack>
            </Container>
        </div>
    );
}
