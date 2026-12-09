import express from "express";
const router = express.Router();

import * as controller from "../controllers/statistic.controller.js";
import { requirePermission } from "../middlewares/permission.middleware.js";

router.get(
  "/revenue",
  requirePermission("statistics_view"),
  controller.revenue,
);

router.get(
  "/products",
  requirePermission("statistics_view"),
  controller.products,
);

router.get("/staff", requirePermission("statistics_view"), controller.staff);

router.get(
  "/customers",
  requirePermission("statistics_view"),
  controller.customers,
);

export default router;
