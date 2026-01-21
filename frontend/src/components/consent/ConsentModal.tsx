import { useState } from 'react';
import { Modal, Stack, Checkbox, Button, Text, ScrollArea, Paper, Group, ThemeIcon, Divider, Alert } from '@mantine/core';
import { IconShieldCheck, IconAlertCircle, IconCheck } from '@tabler/icons-react';

export interface ConsentItem {
    type: string;
    label: string;
    description: string;
    required: boolean;
    text: string;
}

export const CONSENT_ITEMS: ConsentItem[] = [
    {
        type: 'personal_data_collection',
        label: '개인정보 수집 동의',
        description: '서비스 제공을 위해 필요한 개인정보를 수집합니다.',
        required: true,
        text: `[개인정보 수집 동의]

1. 수집하는 개인정보 항목
- 학생 이름, 학교명, 학년
- 연락처(전화번호, 이메일)
- 생활기록부 내용

2. 개인정보의 수집 및 이용 목적
- AI 생활기록부 분석 서비스 제공
- 분석 결과 안내 및 서비스 관련 연락

3. 개인정보의 보유 및 이용 기간
- 서비스 이용 종료 후 1년간 보관
- 관련 법령에 의한 보관 의무가 있는 경우 해당 기간

4. 동의를 거부할 권리 및 거부 시 불이익
- 귀하는 개인정보 수집에 동의하지 않을 수 있습니다.
- 다만, 동의하지 않을 경우 서비스 이용이 제한됩니다.`
    },
    {
        type: 'personal_data_processing',
        label: '개인정보 처리 동의',
        description: 'AI 분석을 위해 생활기록부 데이터를 처리합니다.',
        required: true,
        text: `[개인정보 처리 동의]

1. 처리하는 개인정보의 항목
- 학생생활기록부에 포함된 모든 정보
- 학업 성적, 세부능력 및 특기사항
- 창의적 체험활동, 독서활동 등

2. 개인정보 처리 방법
- AI 모델을 통한 텍스트 분석
- 강점/약점 도출 및 개선점 분석
- 분석 결과 리포트 생성

3. 개인정보의 제3자 제공
- 원칙적으로 제3자에게 제공하지 않습니다.
- 다만, AI 분석을 위해 데이터가 암호화되어 처리됩니다.

4. 개인정보의 파기
- 이용 목적 달성 후 지체 없이 파기합니다.`
    },
    {
        type: 'terms_of_service',
        label: '서비스 이용약관 동의',
        description: 'StudyAI 서비스 이용에 관한 약관입니다.',
        required: true,
        text: `[서비스 이용약관]

제1조 (목적)
본 약관은 StudyAI(이하 "서비스")의 이용에 관한 기본적인 사항을 규정합니다.

제2조 (서비스의 제공)
1. 서비스는 AI 기반 생활기록부 분석 서비스를 제공합니다.
2. 분석 결과는 참고용이며, 절대적인 평가가 아닙니다.

제3조 (이용자의 의무)
1. 이용자는 타인의 개인정보를 무단으로 사용하지 않습니다.
2. 본인 또는 법정대리인의 동의 하에 정보를 제공합니다.

제4조 (서비스의 제한)
1. 서비스는 시스템 점검 등으로 일시 중단될 수 있습니다.
2. 부정한 방법으로 서비스를 이용하는 경우 제한될 수 있습니다.

제5조 (면책)
1. 서비스는 분석 결과의 정확성을 보장하지 않습니다.
2. 이용자의 판단에 의한 결정에 대해 책임지지 않습니다.`
    },
    {
        type: 'privacy_policy',
        label: '개인정보처리방침 동의',
        description: '개인정보 처리에 관한 정책입니다.',
        required: true,
        text: `[개인정보처리방침]

제1조 (개인정보의 처리 목적)
StudyAI는 다음의 목적을 위하여 개인정보를 처리합니다.
- AI 생활기록부 분석 서비스 제공
- 서비스 개선 및 품질 향상

제2조 (개인정보의 처리 및 보유 기간)
1. 이용자의 개인정보는 서비스 이용기간 동안 보유됩니다.
2. 이용 종료 후 1년간 보관 후 파기됩니다.

제3조 (개인정보의 제3자 제공)
원칙적으로 개인정보를 제3자에게 제공하지 않습니다.

제4조 (정보주체의 권리·의무)
이용자는 언제든지 개인정보의 열람, 정정, 삭제, 처리정지를 요청할 수 있습니다.

제5조 (개인정보의 안전성 확보조치)
- 개인정보 암호화
- 접근권한 관리
- 보안프로그램 설치 및 운영`
    },
    {
        type: 'marketing',
        label: '마케팅 정보 수신 동의 (선택)',
        description: '서비스 관련 이벤트 및 혜택 정보를 받습니다.',
        required: false,
        text: `[마케팅 정보 수신 동의]

1. 수신 정보 내용
- 서비스 업데이트 안내
- 이벤트 및 프로모션 정보
- 교육 관련 유용한 정보

2. 수신 방법
- 이메일
- SMS/문자메시지

3. 수신 동의 철회
- 언제든지 수신 동의를 철회할 수 있습니다.
- 마이페이지 또는 고객센터를 통해 철회 가능합니다.

※ 본 동의는 선택사항이며, 동의하지 않아도 서비스 이용이 가능합니다.`
    }
];

interface ConsentModalProps {
    opened: boolean;
    onClose: () => void;
    onSubmit: (consents: { type: string; isConsented: boolean; text: string }[]) => void;
    loading?: boolean;
    error?: string;
}

export function ConsentModal({ opened, onClose, onSubmit, loading, error }: ConsentModalProps) {
    const [consents, setConsents] = useState<Record<string, boolean>>(
        CONSENT_ITEMS.reduce((acc, item) => ({ ...acc, [item.type]: false }), {})
    );
    const [expandedItem, setExpandedItem] = useState<string | null>(null);

    const handleCheckAll = (checked: boolean) => {
        const newConsents = CONSENT_ITEMS.reduce((acc, item) => ({ ...acc, [item.type]: checked }), {});
        setConsents(newConsents);
    };

    const handleCheckRequired = () => {
        const newConsents = { ...consents };
        CONSENT_ITEMS.filter(item => item.required).forEach(item => {
            newConsents[item.type] = true;
        });
        setConsents(newConsents);
    };

    const handleSubmit = () => {
        const requiredConsents = CONSENT_ITEMS.filter(item => item.required);
        const allRequiredChecked = requiredConsents.every(item => consents[item.type]);

        if (!allRequiredChecked) {
            return;
        }

        const consentData = CONSENT_ITEMS.map(item => ({
            type: item.type,
            isConsented: consents[item.type],
            text: item.text
        }));

        onSubmit(consentData);
    };

    const allChecked = CONSENT_ITEMS.every(item => consents[item.type]);
    const allRequiredChecked = CONSENT_ITEMS.filter(item => item.required).every(item => consents[item.type]);

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={
                <Group gap="xs">
                    <ThemeIcon size="md" radius="xl" color="cyan" variant="light">
                        <IconShieldCheck size={16} />
                    </ThemeIcon>
                    <Text fw={600}>개인정보 수집 및 이용 동의</Text>
                </Group>
            }
            size="lg"
            centered
        >
            <Stack gap="md">
                {error && (
                    <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light">
                        {error}
                    </Alert>
                )}

                <Paper p="sm" bg="gray.0" radius="md">
                    <Group justify="space-between">
                        <Checkbox
                            label="전체 동의"
                            checked={allChecked}
                            onChange={(e) => handleCheckAll(e.currentTarget.checked)}
                            disabled={loading}
                            fw={600}
                        />
                        <Button variant="subtle" size="xs" onClick={handleCheckRequired} disabled={loading}>
                            필수만 동의
                        </Button>
                    </Group>
                </Paper>

                <Divider />

                <ScrollArea h={300} type="auto" offsetScrollbars>
                    <Stack gap="xs">
                        {CONSENT_ITEMS.map((item) => (
                            <Paper key={item.type} p="sm" withBorder radius="md">
                                <Checkbox
                                    label={
                                        <Group gap="xs">
                                            <Text size="sm">{item.label}</Text>
                                            {item.required && (
                                                <Text size="xs" c="red">(필수)</Text>
                                            )}
                                        </Group>
                                    }
                                    description={item.description}
                                    checked={consents[item.type]}
                                    onChange={(e) => setConsents({ ...consents, [item.type]: e.currentTarget.checked })}
                                    disabled={loading}
                                />
                                <Button
                                    variant="subtle"
                                    size="xs"
                                    mt="xs"
                                    onClick={() => setExpandedItem(expandedItem === item.type ? null : item.type)}
                                >
                                    {expandedItem === item.type ? '내용 닫기' : '내용 보기'}
                                </Button>
                                {expandedItem === item.type && (
                                    <Paper mt="xs" p="xs" bg="gray.1" radius="sm">
                                        <ScrollArea h={150}>
                                            <Text size="xs" style={{ whiteSpace: 'pre-wrap' }}>
                                                {item.text}
                                            </Text>
                                        </ScrollArea>
                                    </Paper>
                                )}
                            </Paper>
                        ))}
                    </Stack>
                </ScrollArea>

                <Divider />

                <Group justify="flex-end" gap="sm">
                    <Button variant="subtle" color="gray" onClick={onClose} disabled={loading}>
                        취소
                    </Button>
                    <Button
                        color="cyan"
                        leftSection={<IconCheck size={16} />}
                        onClick={handleSubmit}
                        disabled={!allRequiredChecked}
                        loading={loading}
                    >
                        동의하고 계속하기
                    </Button>
                </Group>
            </Stack>
        </Modal>
    );
}
