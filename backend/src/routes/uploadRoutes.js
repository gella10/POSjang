import { Router } from "express";
import { uploadMenuImage } from "../controllers/uploadController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = Router();

router.post(
  "/menu-image",
  authenticate,
  authorize("OWNER"),
  upload.single("image"),
  uploadMenuImage
);

export default router;
