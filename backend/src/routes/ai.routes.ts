import { Router } from "express";
import { AIController } from "../controllers/ai.controller";

const router = Router();
const aiController = new AIController();

router.post("/analyze", aiController.performAnalysis.bind(aiController));
router.get("/status/:jobId", aiController.getStatus.bind(aiController));
router.get("/latest", aiController.getLatest.bind(aiController));
router.get("/config", aiController.getConfig.bind(aiController));

export default router;
