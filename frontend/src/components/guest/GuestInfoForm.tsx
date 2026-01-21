import { useState } from 'react';
import { TextInput, Stack, Button, Paper, Title, Text, Group, ThemeIcon, Alert } from '@mantine/core';
import { IconUser, IconSchool, IconPhone, IconMail, IconCheck, IconAlertCircle } from '@tabler/icons-react';

export interface GuestInfoData {
    studentName: string;
    schoolName: string;
    grade?: string;
    contactPhone: string;
    contactEmail: string;
}

interface GuestInfoFormProps {
    onSubmit: (data: GuestInfoData) => void;
    onCancel?: () => void;
    loading?: boolean;
    error?: string;
}

export function GuestInfoForm({ onSubmit, onCancel, loading, error }: GuestInfoFormProps) {
    const [studentName, setStudentName] = useState('');
    const [schoolName, setSchoolName] = useState('');
    const [grade, setGrade] = useState('');
    const [contactPhone, setContactPhone] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!studentName.trim()) {
            newErrors.studentName = '학생 이름을 입력해주세요';
        }

        if (!schoolName.trim()) {
            newErrors.schoolName = '학교명을 입력해주세요';
        }

        if (!contactPhone.trim()) {
            newErrors.contactPhone = '연락처를 입력해주세요';
        } else if (!/^[0-9\-+\s()]+$/.test(contactPhone)) {
            newErrors.contactPhone = '올바른 전화번호 형식을 입력해주세요';
        }

        if (!contactEmail.trim()) {
            newErrors.contactEmail = '이메일을 입력해주세요';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
            newErrors.contactEmail = '올바른 이메일 형식을 입력해주세요';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        onSubmit({
            studentName: studentName.trim(),
            schoolName: schoolName.trim(),
            grade: grade.trim() || undefined,
            contactPhone: contactPhone.trim(),
            contactEmail: contactEmail.trim(),
        });
    };

    return (
        <Paper p="xl" radius="md" withBorder>
            <form onSubmit={handleSubmit}>
                <Stack gap="md">
                    <Group gap="xs" mb="xs">
                        <ThemeIcon size="md" radius="xl" color="cyan" variant="light">
                            <IconUser size={16} />
                        </ThemeIcon>
                        <Title order={4}>학생 정보 입력</Title>
                    </Group>

                    <Text size="sm" c="dimmed" mb="md">
                        분석 서비스 이용을 위해 아래 정보를 입력해주세요. (모두 필수)
                    </Text>

                    {error && (
                        <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light">
                            {error}
                        </Alert>
                    )}

                    <TextInput
                        label="학생 이름"
                        placeholder="홍길동"
                        leftSection={<IconUser size={16} />}
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        error={errors.studentName}
                        required
                        disabled={loading}
                    />

                    <TextInput
                        label="학교명"
                        placeholder="○○고등학교"
                        leftSection={<IconSchool size={16} />}
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        error={errors.schoolName}
                        required
                        disabled={loading}
                    />

                    <TextInput
                        label="학년 (선택)"
                        placeholder="예: 3학년"
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        disabled={loading}
                    />

                    <TextInput
                        label="연락처"
                        placeholder="010-0000-0000"
                        leftSection={<IconPhone size={16} />}
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        error={errors.contactPhone}
                        required
                        disabled={loading}
                    />

                    <TextInput
                        label="이메일"
                        placeholder="email@example.com"
                        leftSection={<IconMail size={16} />}
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        error={errors.contactEmail}
                        required
                        disabled={loading}
                    />

                    <Group justify="flex-end" mt="md">
                        {onCancel && (
                            <Button variant="subtle" color="gray" onClick={onCancel} disabled={loading}>
                                취소
                            </Button>
                        )}
                        <Button
                            type="submit"
                            color="cyan"
                            leftSection={<IconCheck size={16} />}
                            loading={loading}
                        >
                            정보 입력 완료
                        </Button>
                    </Group>
                </Stack>
            </form>
        </Paper>
    );
}
