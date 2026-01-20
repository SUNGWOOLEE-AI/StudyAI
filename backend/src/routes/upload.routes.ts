import { Router } from "express";
import multer from "multer";
import { UploadController } from "../controllers/upload.controller";
import path from "path";
import fs from "fs";

const router = Router();
const uploadController = new UploadController();

// Multer Config
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    },
});

const upload = multer({ storage: storage });

router.post("/", upload.single("file"), uploadController.upload.bind(uploadController));

export default router;
