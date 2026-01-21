import {
    EntitySubscriberInterface,
    EventSubscriber,
    InsertEvent,
    UpdateEvent,
    RemoveEvent,
    SoftRemoveEvent,
    RecoverEvent,
} from "typeorm";
import { AuditLog, AuditAction } from "../entities/AuditLog";

const EXCLUDED_ENTITIES = ["AuditLog", "PrivacyConsent"];

const SENSITIVE_FIELDS = ["password", "token", "secret", "oauthId"];

@EventSubscriber()
export class AuditSubscriber implements EntitySubscriberInterface {
    private sanitizeValues(values: Record<string, any> | undefined): Record<string, any> | undefined {
        if (!values) return undefined;

        const sanitized = { ...values };
        for (const field of SENSITIVE_FIELDS) {
            if (field in sanitized) {
                sanitized[field] = "[REDACTED]";
            }
        }
        return sanitized;
    }

    private getChangedFields(
        oldValues: Record<string, any> | undefined,
        newValues: Record<string, any> | undefined
    ): string[] {
        if (!oldValues || !newValues) return [];

        const changedFields: string[] = [];
        const allKeys = new Set([...Object.keys(oldValues), ...Object.keys(newValues)]);

        for (const key of allKeys) {
            if (JSON.stringify(oldValues[key]) !== JSON.stringify(newValues[key])) {
                changedFields.push(key);
            }
        }

        return changedFields;
    }

    private async createAuditLog(
        manager: any,
        entityType: string,
        entityId: string,
        action: AuditAction,
        oldValues?: Record<string, any>,
        newValues?: Record<string, any>,
        changedFields?: string[]
    ): Promise<void> {
        try {
            const auditLogRepository = manager.getRepository(AuditLog);

            const auditLog = auditLogRepository.create({
                entityType,
                entityId,
                action,
                oldValues: this.sanitizeValues(oldValues),
                newValues: this.sanitizeValues(newValues),
                changedFields,
            });

            await auditLogRepository.save(auditLog);
        } catch (error) {
            console.error("Failed to create audit log:", error);
        }
    }

    afterInsert(event: InsertEvent<any>): void | Promise<void> {
        const entityName = event.metadata.name;

        if (EXCLUDED_ENTITIES.includes(entityName)) {
            return;
        }

        const entityId = event.entity?.id;
        if (!entityId) return;

        return this.createAuditLog(
            event.manager,
            entityName,
            entityId,
            AuditAction.CREATE,
            undefined,
            event.entity
        );
    }

    afterUpdate(event: UpdateEvent<any>): void | Promise<void> {
        const entityName = event.metadata.name;

        if (EXCLUDED_ENTITIES.includes(entityName)) {
            return;
        }

        const entityId = event.entity?.id || event.databaseEntity?.id;
        if (!entityId) return;

        const changedFields = this.getChangedFields(
            event.databaseEntity,
            event.entity
        );

        if (changedFields.length === 0) return;

        return this.createAuditLog(
            event.manager,
            entityName,
            entityId,
            AuditAction.UPDATE,
            event.databaseEntity,
            event.entity,
            changedFields
        );
    }

    afterRemove(event: RemoveEvent<any>): void | Promise<void> {
        const entityName = event.metadata.name;

        if (EXCLUDED_ENTITIES.includes(entityName)) {
            return;
        }

        const entityId = event.entity?.id || event.databaseEntity?.id;
        if (!entityId) return;

        return this.createAuditLog(
            event.manager,
            entityName,
            entityId,
            AuditAction.DELETE,
            event.databaseEntity,
            undefined
        );
    }

    afterSoftRemove(event: SoftRemoveEvent<any>): void | Promise<void> {
        const entityName = event.metadata.name;

        if (EXCLUDED_ENTITIES.includes(entityName)) {
            return;
        }

        const entityId = event.entity?.id || event.databaseEntity?.id;
        if (!entityId) return;

        return this.createAuditLog(
            event.manager,
            entityName,
            entityId,
            AuditAction.SOFT_DELETE,
            event.databaseEntity,
            event.entity
        );
    }

    afterRecover(event: RecoverEvent<any>): void | Promise<void> {
        const entityName = event.metadata.name;

        if (EXCLUDED_ENTITIES.includes(entityName)) {
            return;
        }

        const entityId = event.entity?.id || event.databaseEntity?.id;
        if (!entityId) return;

        return this.createAuditLog(
            event.manager,
            entityName,
            entityId,
            AuditAction.RESTORE,
            event.databaseEntity,
            event.entity
        );
    }
}
