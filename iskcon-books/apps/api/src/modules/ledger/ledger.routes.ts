import { Router } from "express";
import { authenticate, authorize } from "../../middleware";
import { LedgerController } from "./ledger.controller";

const router = Router();

router.get("/entries", authenticate, LedgerController.getEntries);

router.get(
  "/balances",
  authenticate,
  authorize("ADMIN", "SUPER_ADMIN"),
  LedgerController.getAllBalances
);

router.get("/balance/:userId", authenticate, LedgerController.getBalance);

router.post(
  "/payment",
  authenticate,
  authorize("ADMIN", "SUPER_ADMIN"),
  LedgerController.recordPayment
);

export default router;
