const express = require("express");
const { z } = require("zod");
const {
  listOrders,
  updateOrderStatus,
  subscribeKitchenStream,
  broadcastKitchenEvent,
} = require("../services/orderService");
const { toggleMenuAvailability } = require("../services/menuService");

const router = express.Router();

const kitchenStatusSchema = z.object({
  status: z.enum(["CONFIRMED", "PREPARING", "READY", "SERVED", "CANCELLED"]),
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
  subscribeKitchenStream(req, res);
});

router.get("/orders", async (req, res) => {
  const status = req.query.status ? String(req.query.status) : null;
  const limit = req.query.limit ? parseId(req.query.limit, "limit") : 50;
  const orders = await listOrders({ limit, status });
  const activeQueue = status
    ? orders
    : orders.filter((o) => ["CONFIRMED", "PREPARING", "READY"].includes(o.status));
  res.json({ orders: activeQueue, count: activeQueue.length });
});

router.patch("/orders/:orderId/status", async (req, res) => {
  const orderId = parseId(req.params.orderId, "orderId");
  const { status } = kitchenStatusSchema.parse(req.body || {});
  const updated = await updateOrderStatus(orderId, status);
  res.json({ status: "success", order: updated });
});

router.patch("/menu/:itemId/86", async (req, res) => {
  const itemId = parseId(req.params.itemId, "itemId");
  const item = await toggleMenuAvailability(itemId);
  broadcastKitchenEvent("menu_86_toggled", item);
  res.json({ status: "success", item });
});

module.exports = router;
