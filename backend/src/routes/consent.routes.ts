import { Router } from "express";
import { ConsentController } from "../controllers/consent.controller";

const router = Router();
const consentController = new ConsentController();

router.post("/", consentController.recordConsent);
router.get("/status", consentController.getConsentStatus);
router.get("/check", consentController.checkRequiredConsents);
router.post("/revoke", consentController.revokeConsent);
router.get("/history", consentController.getConsentHistory);

export default router;
