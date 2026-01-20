import { Group, Button, Title, Container, Anchor, Box } from "@mantine/core";
import { useNavigate, useLocation } from "react-router-dom";
import { IconUser } from "@tabler/icons-react";

export function Header() {
    const navigate = useNavigate();
    const location = useLocation();

    // 현재 페이지 확인 함수
    const isActive = (path: string) => location.pathname === path;

    // 네비게이션 링크 스타일
    const getLinkStyle = (path: string) => ({
        fontWeight: isActive(path) ? 700 : 400,
        color: isActive(path) ? "var(--mantine-color-teal-6)" : "inherit",
        cursor: "pointer",
    });

    return (
        <Box
            component="header"
            style={{
                height: 60,
                borderBottom: "1px solid var(--mantine-color-gray-3)",
                backgroundColor: "white",
            }}
        >
            <Container size="xl" h="100%">
                <Group h="100%" justify="space-between">
                    {/* 로고 */}
                    <Anchor
                        onClick={() => navigate("/")}
                        underline="never"
                        style={{ cursor: "pointer" }}
                    >
                        <Title order={3} c="teal">
                            StudyAI
                        </Title>
                    </Anchor>

                    {/* 네비게이션 메뉴 */}
                    <Group gap="xl">
                        <Anchor
                            onClick={() => navigate("/")}
                            underline="never"
                            style={getLinkStyle("/")}
                        >
                            홈
                        </Anchor>
                        <Anchor
                            onClick={() => navigate("/upload")}
                            underline="never"
                            style={getLinkStyle("/upload")}
                        >
                            분석하기
                        </Anchor>
                        <Anchor
                            onClick={() => navigate("/guest-upload")}
                            underline="never"
                            style={getLinkStyle("/guest-upload")}
                        >
                            무료 체험
                        </Anchor>
                        <Anchor
                            onClick={() => navigate("/sample-report")}
                            underline="never"
                            style={getLinkStyle("/sample-report")}
                        >
                            샘플 리포트
                        </Anchor>
                    </Group>

                    {/* 인증 버튼 */}
                    <Group gap="sm">
                        <Button
                            variant="subtle"
                            leftSection={<IconUser size={16} />}
                            onClick={() => navigate("/login")}
                        >
                            로그인
                        </Button>
                        <Button color="teal" onClick={() => navigate("/login")}>
                            시작하기
                        </Button>
                    </Group>
                </Group>
            </Container>
        </Box>
    );
}
