import { Router } from 'express';
import { requestVerification, confirmVerification } from '../controllers/verification.controller';

const router = Router();

// POST /api/verification/send - 인증번호 발송
router.post('/send', requestVerification);

// POST /api/verification/confirm - 인증번호 확인
router.post('/confirm', confirmVerification);

export default router;
