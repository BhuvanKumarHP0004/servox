const fs = require("fs");
const path = require("path");
const express = require("express");
const { ZodError } = require("zod");

const healthRouter = require("./routes/health");
const heykoalaRouter = require("./routes/heykoala");
const menuRouter = require("./routes/menu");
const ordersRouter = require("./routes/orders");
const kitchenRouter = require("./routes/kitchen");
const waiterRouter = require("./routes/waiter");
const billingAdminRouter = require("./routes/billingAdmin");
const alertsRouter = require("./routes/alerts");
const agentRouter = require("./routes/agent");
const customizationRouter = require("./routes/customization");

const app = express();

app.use(express.json({ limit: "10mb" }));

app.use((_req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-API-Key");
  next();
});

app.options("/{*splat}", (_req, res) => {
  res.sendStatus(204);
});

app.use(healthRouter);

app.get("/api/v1", (_req, res) => {
  res.json({
    service: "servox-api",
    version: "1.0.0",
    architecture: {
      channels: {
        call_stt_tts: [
          "POST /api/v1/calls/start",
          "POST /api/v1/heykoala/web-call",
          "POST /api/v1/heykoala/webhook",
          "POST /api/v1/heykoala/events",
        ],
        web_voice_stt: [
          "POST /api/v1/web-voice/session",
          "POST /api/v1/web-voice/input",
          "POST /api/v1/voice/parse",
        ],
      },
      agent_memory_cache: [
        "POST /api/v1/agent/chat",
        "GET /api/v1/agent/memory/:sessionId",
        "GET /api/v1/agent/memory/table/:tableNumber",
        "DELETE /api/v1/agent/memory/:sessionId",
      ],
      kitchen: [
        "GET /api/v1/kitchen/stream",
        "GET /api/v1/kitchen/orders",
        "PATCH /api/v1/kitchen/orders/:orderId/status",
        "PATCH /api/v1/kitchen/menu/:itemId/86",
      ],
      waiter: [
        "GET /api/v1/waiter/stream",
        "GET /api/v1/waiter/tasks",
        "POST /api/v1/waiter/tasks",
        "POST /api/v1/waiter/call",
        "PATCH /api/v1/waiter/tasks/:taskId/status",
        "GET /api/v1/waiter/tables",
      ],
      alerts: [
        "GET /api/v1/alerts/stream",
        "GET /api/v1/alerts",
        "POST /api/v1/alerts/evaluate",
        "PATCH /api/v1/alerts/:alertId/acknowledge",
        "PATCH /api/v1/alerts/:alertId/resolve",
      ],
      billing_and_admin: [
        "GET /api/v1/billing/tables/:tableNumber",
        "POST /api/v1/billing/tables/:tableNumber/settle",
        "GET /api/v1/admin/overview",
        "GET /api/v1/admin/calls",
        "GET /api/v1/admin/cache",
        "GET /api/v1/admin/db-health",
        "GET /api/v1/admin/memory-blocks",
        "GET /api/v1/admin/customization/profile",
        "PUT /api/v1/admin/customization/profile",
        "POST /api/v1/admin/customization/menu-upload",
        "GET /api/v1/admin/customization/offers",
        "POST /api/v1/admin/customization/offers",
        "PATCH /api/v1/admin/customization/offers/:offerId",
        "DELETE /api/v1/admin/customization/offers/:offerId",
        "GET /api/v1/admin/customization/playbook",
        "PUT /api/v1/admin/customization/playbook/:ruleNumber",
        "POST /api/v1/admin/customization/playbook",
        "POST /api/v1/admin/rag/sync",
        "POST /api/v1/admin/rag/ingest",
        "GET /api/v1/admin/rag/documents",
        "POST /api/v1/admin/rag/query",
        "GET /api/v1/menu",
        "GET /api/v1/menu/frequent",
        "POST /api/v1/menu/items",
        "PUT /api/v1/menu/items/:itemId",
        "PATCH /api/v1/menu/items/:itemId/toggle-availability",
        "PATCH /api/v1/menu/items/:itemId/stock",
        "DELETE /api/v1/menu/items/:itemId",
        "GET /api/v1/orders",
        "GET /api/v1/orders/:orderId",
        "POST /api/v1/orders/confirm",
        "PATCH /api/v1/orders/:orderId/status",
        "GET /api/v1/orders/table/:tableNumber/bill",
        "POST /api/v1/orders/table/:tableNumber/settle",
        "GET /api/v1/tables",
      ],
      health: ["GET /health", "GET /api/v1/health/audio-config"],
    },
  });
});

app.use("/api/v1/heykoala", heykoalaRouter);
app.use("/api/v1/menu", menuRouter);
app.use("/api/v1/kitchen", kitchenRouter);
app.use("/api/v1/waiter", waiterRouter);
app.use("/api/v1/alerts", alertsRouter);
app.use("/api/v1", customizationRouter);
app.use("/api/v1", billingAdminRouter);
app.use("/api/v1", ordersRouter);
app.use("/api/v1", agentRouter);

const distDir = path.join(__dirname, "../dist");
const distIndexPath = path.join(distDir, "index.html");

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
}

app.all("/api/{*splat}", (_req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

app.get("/{*splat}", (req, res, next) => {
  if (fs.existsSync(distIndexPath)) {
    return res.sendFile(distIndexPath);
  }
  return next();
});

app.use((_req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

app.use((err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Validation failed",
      details: err.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error("Server error:", err);
  }
  return res.status(statusCode).json({
    error: err.message || "Internal server error",
  });
});

module.exports = app;
