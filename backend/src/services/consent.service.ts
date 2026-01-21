import { AppDataSource } from "../config/data-source";
import { PrivacyConsent, ConsentType } from "../entities/PrivacyConsent";

export interface ConsentInput {
    userId?: string;
    guestSessionId?: string;
    consentType: ConsentType;
    consentVersion?: string;
    isConsented: boolean;
    consentText?: string;
    ipAddress?: string;
    userAgent?: string;
}

export interface ConsentStatus {
    consentType: ConsentType;
    isConsented: boolean;
    consentVersion: string;
    consentedAt?: Date;
}

const REQUIRED_CONSENTS: ConsentType[] = [
    ConsentType.PERSONAL_DATA_COLLECTION,
    ConsentType.PERSONAL_DATA_PROCESSING,
    ConsentType.TERMS_OF_SERVICE,
    ConsentType.PRIVACY_POLICY,
];

export class ConsentService {
    private consentRepository = AppDataSource.getRepository(PrivacyConsent);

    async recordConsent(input: ConsentInput): Promise<PrivacyConsent> {
        const existingConsent = await this.consentRepository.findOne({
            where: {
                ...(input.userId ? { userId: input.userId } : {}),
                ...(input.guestSessionId ? { guestSessionId: input.guestSessionId } : {}),
                consentType: input.consentType,
            },
            order: { consentedAt: "DESC" },
        });

        if (existingConsent && existingConsent.isConsented === input.isConsented) {
            return existingConsent;
        }

        const consent = this.consentRepository.create({
            userId: input.userId,
            guestSessionId: input.guestSessionId,
            consentType: input.consentType,
            consentVersion: input.consentVersion || "1.0",
            isConsented: input.isConsented,
            consentText: input.consentText,
            ipAddress: input.ipAddress,
            userAgent: input.userAgent,
        });

        return await this.consentRepository.save(consent);
    }

    async recordMultipleConsents(
        inputs: ConsentInput[]
    ): Promise<PrivacyConsent[]> {
        const results: PrivacyConsent[] = [];
        for (const input of inputs) {
            const consent = await this.recordConsent(input);
            results.push(consent);
        }
        return results;
    }

    async getConsentStatus(
        userId?: string,
        guestSessionId?: string
    ): Promise<ConsentStatus[]> {
        const statuses: ConsentStatus[] = [];

        for (const consentType of Object.values(ConsentType)) {
            const consent = await this.consentRepository.findOne({
                where: {
                    ...(userId ? { userId } : {}),
                    ...(guestSessionId ? { guestSessionId } : {}),
                    consentType,
                },
                order: { consentedAt: "DESC" },
            });

            statuses.push({
                consentType,
                isConsented: consent?.isConsented ?? false,
                consentVersion: consent?.consentVersion ?? "1.0",
                consentedAt: consent?.consentedAt,
            });
        }

        return statuses;
    }

    async hasRequiredConsents(
        userId?: string,
        guestSessionId?: string
    ): Promise<{ hasAll: boolean; missing: ConsentType[] }> {
        const missing: ConsentType[] = [];

        for (const requiredType of REQUIRED_CONSENTS) {
            const consent = await this.consentRepository.findOne({
                where: {
                    ...(userId ? { userId } : {}),
                    ...(guestSessionId ? { guestSessionId } : {}),
                    consentType: requiredType,
                    isConsented: true,
                },
                order: { consentedAt: "DESC" },
            });

            if (!consent) {
                missing.push(requiredType);
            }
        }

        return {
            hasAll: missing.length === 0,
            missing,
        };
    }

    async revokeConsent(
        consentType: ConsentType,
        userId?: string,
        guestSessionId?: string
    ): Promise<void> {
        const consent = await this.consentRepository.findOne({
            where: {
                ...(userId ? { userId } : {}),
                ...(guestSessionId ? { guestSessionId } : {}),
                consentType,
                isConsented: true,
            },
            order: { consentedAt: "DESC" },
        });

        if (consent) {
            consent.revokedAt = new Date();
            consent.isConsented = false;
            await this.consentRepository.save(consent);
        }
    }

    async getConsentHistory(
        userId?: string,
        guestSessionId?: string
    ): Promise<PrivacyConsent[]> {
        return await this.consentRepository.find({
            where: {
                ...(userId ? { userId } : {}),
                ...(guestSessionId ? { guestSessionId } : {}),
            },
            order: { consentedAt: "DESC" },
        });
    }
}
