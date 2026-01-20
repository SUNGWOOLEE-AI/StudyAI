import { notifications } from "@mantine/notifications";
import { IconCheck, IconX, IconInfoCircle, IconAlertTriangle } from "@tabler/icons-react";
import { createElement } from "react";

type NotificationType = "success" | "error" | "info" | "warning";

interface ShowNotificationOptions {
    title: string;
    message: string;
    type?: NotificationType;
    autoClose?: number | false;
}

const iconMap: Record<NotificationType, React.ReactNode> = {
    success: createElement(IconCheck, { size: 18 }),
    error: createElement(IconX, { size: 18 }),
    info: createElement(IconInfoCircle, { size: 18 }),
    warning: createElement(IconAlertTriangle, { size: 18 }),
};

const colorMap: Record<NotificationType, string> = {
    success: "green",
    error: "red",
    info: "blue",
    warning: "yellow",
};

export function useNotification() {
    const show = ({
        title,
        message,
        type = "info",
        autoClose = 5000,
    }: ShowNotificationOptions) => {
        notifications.show({
            title,
            message,
            color: colorMap[type],
            icon: iconMap[type],
            autoClose,
        });
    };

    return {
        success: (title: string, message: string) =>
            show({ title, message, type: "success" }),
        error: (title: string, message: string) =>
            show({ title, message, type: "error" }),
        info: (title: string, message: string) =>
            show({ title, message, type: "info" }),
        warning: (title: string, message: string) =>
            show({ title, message, type: "warning" }),
        show,
    };
}
