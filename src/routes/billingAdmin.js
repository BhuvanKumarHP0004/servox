const express = require("express");
const { z } = require("zod");
const { getTableBill, settleTable, listTables } = require("../services/orderService");
const { getAdminOverview, listCallSessions, getDbConnectionsReport } = require("../services/adminService");
const {
  ingestAuditDocument,
  syncOperationalAuditCorpus,
  listAuditDocuments,
} = require("../services/auditRagService");
const { runAdminAuditRag } = require("../agent/adminAuditAgent");
const { CACHE_KEYS, checkCacheHealth, listCacheKeys } = require("../cache/redisCache");

const router = express.Router();

const ragIngestSchema = z.object({
  doc_type: z
    .enum([
      "SYSTEM_POLICY",
      "ALERT_AUDIT",
      "ORDER_AUDIT",
      "WAITER_AUDIT",
      "VOICE_CALL_AUDIT",
      "INVENTORY_AUDIT",
      "ADMIN_AUDIT_NOTE",
    ])
    .optional()
    .default("ADMIN_AUDIT_NOTE"),
  source_table: z.string().max(60).nullable().optional(),
  source_id: z.string().max(120).nullable().optional(),
  table_number: z.number().int().min(1).max(30).nullable().optional(),
  title: z.string().min(2).max(240),
  content: z.string().min(2),
  metadata: z.record(z.unknown()).optional().default({}),
});

const ragQuerySchema = z.object({
  question: z.string().min(2),
  session_id: z.string().max(100).optional().default("admin-default"),
  auto_sync: z.boolean().optional().default(true),
  doc_type: z.string().max(50).nullable().optional(),
  table_number: z.number().int().min(1).max(30).nullable().optional(),
});

function parseTableNumber(raw) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1 || num > 30) {
    const err = new Error("Invalid tableNumber (must be 1..30)");
    err.statusCode = 400;
    throw err;
  }
  return num;
}

router.get("/billing/tables/:tableNumber", async (req, res) => {
  const tableNumber = parseTableNumber(req.params.tableNumber);
  const bill = await getTableBill(tableNumber);
  res.json(bill);
});

router.post("/billing/tables/:tableNumber/settle", async (req, res) => {
  const tableNumber = parseTableNumber(req.params.tableNumber);
  const settled = await settleTable(tableNumber);
  res.json(settled);
});

router.get("/admin/overview", async (_req, res) => {
  const [overview, tables] = await Promise.all([getAdminOverview(), listTables()]);
  res.json({ ...overview, tables });
});

router.get("/admin/calls", async (req, res) => {
  const limit = req.query.limit ? Math.min(Math.max(Number(req.query.limit) || 30, 1), 100) : 30;
  const calls = await listCallSessions({ limit });
  res.json({ calls, count: calls.length });
});

router.get("/admin/cache", async (_req, res) => {
  const [health, snapshot] = await Promise.all([checkCacheHealth(), listCacheKeys("servox:*")]);
  res.json({
    auth_required: false,
    connection: health,
    cached_key_patterns: Object.keys(CACHE_KEYS),
    ...snapshot,
  });
});

router.get("/admin/db-health", async (_req, res) => {
  const report = await getDbConnectionsReport();
  res.json(report);
});

router.post("/admin/rag/sync", async (req, res) => {
  const limitPerSource = req.body && req.body.limit_per_source ? Number(req.body.limit_per_source) : 50;
  const summary = await syncOperationalAuditCorpus({ limitPerSource });
  res.json({ status: "synced", ...summary });
});

router.post("/admin/rag/ingest", async (req, res) => {
  const payload = ragIngestSchema.parse(req.body || {});
  const document = await ingestAuditDocument(payload);
  res.status(201).json({ status: "ingested", document });
});

router.get("/admin/rag/documents", async (req, res) => {
  const docType = req.query.doc_type ? String(req.query.doc_type) : null;
  const tableNumber = req.query.table_number ? Number(req.query.table_number) : null;
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const data = await listAuditDocuments({ docType, tableNumber, limit });
  res.json(data);
});

router.post("/admin/rag/query", async (req, res) => {
  const payload = ragQuerySchema.parse(req.body || {});
  const result = await runAdminAuditRag({
    question: payload.question,
    sessionId: payload.session_id,
    autoSync: payload.auto_sync,
    docType: payload.doc_type || null,
    tableNumber: payload.table_number || null,
  });
  res.json(result);
});

module.exports = router;
