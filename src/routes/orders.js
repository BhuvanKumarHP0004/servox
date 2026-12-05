const express = require("express");
const { z } = require("zod");
const {
  listOrders,
  getOrderById,
  confirmOrder,
  updateOrderStatus,
  getTableBill,
  settleTable,
  listTables,
  subscribeKitchenStream,
} = require("../services/orderService");

const router = express.Router();

const confirmOrderSchema = z.object({
  table_number: z.number().int().min(1).max(30),
  items: z
    .array(
      z.object({
        menu_item_id: z.number().int().positive(),
        quantity: z.number().int().min(1),
        modifiers: z.string().optional().default(""),
      })
    )
    .min(1),
  notes: z.string().optional().default(""),
  call_room_name: z.string().optional().nullable().default(null),
});

const statusSchema = z.object({
  status: z.enum(["DRAFT", "CONFIRMED", "PREPARING", "READY", "SERVED", "SETTLED", "CANCELLED"]),
});

function parseIntParam(raw, label, min = 1, max = Number.MAX_SAFE_INTEGER) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < min || num > max) {
    const err = new Error(`Invalid ${label}`);
    err.statusCode = 400;
    throw err;
  }
  return num;
}

router.get("/orders", async (req, res) => {
  const limit = req.query.limit ? parseIntParam(req.query.limit, "limit", 1, 200) : 50;
  const tableNumber = req.query.table_number
    ? parseIntParam(req.query.table_number, "table_number", 1, 30)
    : null;
  const status = req.query.status ? String(req.query.status) : null;

  const orders = await listOrders({ limit, tableNumber, status });
  res.json({ orders, count: orders.length });
});

router.post("/orders/confirm", async (req, res) => {
  const payload = confirmOrderSchema.parse(req.body || {});
  const order = await confirmOrder(payload);
  res.status(201).json(order);
});

router.get("/orders/table/:tableNumber/bill", async (req, res) => {
  const tableNumber = parseIntParam(req.params.tableNumber, "tableNumber", 1, 30);
  const bill = await getTableBill(tableNumber);
  res.json(bill);
});

router.post("/orders/table/:tableNumber/settle", async (req, res) => {
  const tableNumber = parseIntParam(req.params.tableNumber, "tableNumber", 1, 30);
  const settled = await settleTable(tableNumber);
  res.json(settled);
});

router.get("/orders/:orderId", async (req, res) => {
  const orderId = parseIntParam(req.params.orderId, "orderId", 1);
  const order = await getOrderById(orderId);
  res.json(order);
});

router.patch("/orders/:orderId/status", async (req, res) => {
  const orderId = parseIntParam(req.params.orderId, "orderId", 1);
  const { status } = statusSchema.parse(req.body || {});
  const updated = await updateOrderStatus(orderId, status);
  res.json({ status: "success", order: updated });
});

router.get("/tables", async (_req, res) => {
  const tables = await listTables();
  res.json({ tables, count: tables.length });
});

router.get("/kitchen/stream", (req, res) => {
  subscribeKitchenStream(req, res);
});

module.exports = router;
