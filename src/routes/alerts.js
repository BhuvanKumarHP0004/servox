const express = require("express");
const { z } = require("zod");
const {
  subscribeAlertStream,
  listAlerts,
  acknowledgeAlert,
  resolveAlert,
  evaluateOperationalAlerts,
} = require("../services/alertService");

const router = express.Router();

const ackSchema = z.object({
  acknowledged_by: z.string().min(1).max(80).default("operator"),
});

function parseId(raw, label) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    const err = new Error(`Invalid ${label}`);
    err.statusCode = 400;
    throw err;
  }
  return id;
}

router.get("/stream", (req, res) => {
  subscribeAlertStream(req, res);
});

router.get("/", async (req, res) => {
  const status = req.query.status ? String(req.query.status) : "ACTIVE";
  const targetRole = req.query.target_role ? String(req.query.target_role) : null;
  const alertType = req.query.alert_type ? String(req.query.alert_type) : null;
  const tableNumber = req.query.table_number ? parseId(req.query.table_number, "table_number") : null;
  const limit = req.query.limit ? parseId(req.query.limit, "limit") : 100;

  const alerts = await listAlerts({ status, targetRole, alertType, tableNumber, limit });
  res.json({ alerts, count: alerts.length });
});

router.post("/evaluate", async (_req, res) => {
  const summary = await evaluateOperationalAlerts();
  res.json(summary);
});

router.patch("/:alertId/acknowledge", async (req, res) => {
  const alertId = parseId(req.params.alertId, "alertId");
  const { acknowledged_by } = ackSchema.parse(req.body || {});
  const alert = await acknowledgeAlert(alertId, acknowledged_by);
  res.json({ status: "acknowledged", alert });
});

router.patch("/:alertId/resolve", async (req, res) => {
  const alertId = parseId(req.params.alertId, "alertId");
  const alert = await resolveAlert(alertId);
  res.json({ status: "resolved", alert });
});

module.exports = router;
