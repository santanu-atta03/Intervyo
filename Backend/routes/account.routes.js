import express from "express";
import {
  deleteAccount,
  requestAccountDeletionCode,
} from "../controllers/Account.controller.js";
import { authenticateIdentity } from "../middlewares/auth.js";

const router = express.Router();

router.post(
  "/deletion-challenge",
  authenticateIdentity,
  requestAccountDeletionCode,
);
router.delete("/", authenticateIdentity, deleteAccount);

export default router;
