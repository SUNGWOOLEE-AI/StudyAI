import { Router } from "express";
import { GuestInfoController } from "../controllers/guest-info.controller";

const router = Router();
const guestInfoController = new GuestInfoController();

router.post("/info", guestInfoController.createGuestSession);
router.get("/info/:sessionId", guestInfoController.getGuestInfo);
router.put("/info/:sessionId", guestInfoController.updateGuestInfo);
router.get("/validate/:sessionId", guestInfoController.validateSession);

export default router;
