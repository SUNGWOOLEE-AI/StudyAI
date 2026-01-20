import { Router } from "express";
import { PaymentController } from "../modules/payment";

const router = Router();

router.post("/complete", PaymentController.complete);
// router.get("/products", PaymentController.getProducts); // If implemented

export default router;
