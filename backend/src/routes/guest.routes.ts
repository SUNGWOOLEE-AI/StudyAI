import { Router, Request, Response } from "express";
import { GuestInfoController } from "../controllers/guest-info.controller";
import { createGuestToken } from "../services/guest-token.service";
import { getErrorMessage } from "../types/common";

const router = Router();
const guestInfoController = new GuestInfoController();

// Guest token endpoint - issues JWT after verification
router.post("/token", async (req: Request, res: Response) => {
    try {
        const { sessionId, verificationId } = req.body;

        if (!sessionId || !verificationId) {
            res.status(400).json({ success: false, message: "sessionId and verificationId required" });
            return;
        }

        if (!sessionId.startsWith('guest-')) {
            res.status(400).json({ success: false, message: "Invalid session ID format" });
            return;
        }

        const result = await createGuestToken(sessionId, verificationId);
        if (!result.success) {
            res.status(401).json({ success: false, message: result.message });
            return;
        }

        res.json({ success: true, token: result.token });
    } catch (error: unknown) {
        res.status(500).json({ success: false, message: getErrorMessage(error) });
    }
});

router.post("/info", guestInfoController.createGuestSession);
router.get("/info/:sessionId", guestInfoController.getGuestInfo);
router.put("/info/:sessionId", guestInfoController.updateGuestInfo);
router.get("/validate/:sessionId", guestInfoController.validateSession);

export default router;
