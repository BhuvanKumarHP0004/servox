const express = require("express");
const { z } = require("zod");
const {
  listMenu,
  getFrequentMenuItems,
  createMenuItem,
  updateMenuItem,
  toggleMenuAvailability,
  updateMenuStock,
  deleteMenuItem,
} = require("../services/menuService");

const router = express.Router();

const createMenuSchema = z.object({
  name: z.string().min(1).max(120),
  category: z.string().min(1).max(60).default("General"),
  price_inr: z.number().positive(),
  stock_qty: z.number().int().min(0).default(50),
  low_stock_threshold: z.number().int().min(0).default(5),
  prep_time_minutes: z.number().int().min(1).default(10),
  aliases: z.array(z.string()).default([]),
});

const updateMenuSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  category: z.string().min(1).max(60).optional(),
  price_inr: z.number().positive().optional(),
  stock_qty: z.number().int().min(0).optional(),
  is_available: z.boolean().optional(),
  low_stock_threshold: z.number().int().min(0).optional(),
  prep_time_minutes: z.number().int().min(1).optional(),
  aliases: z.array(z.string()).optional(),
});

const stockSchema = z.object({
  stock_qty: z.number().int().min(0),
});

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    const err = new Error("Invalid menu item ID");
    err.statusCode = 400;
    throw err;
  }
  return id;
}

router.get("/", async (req, res) => {
  const onlyAvailable = req.query.only_available === "true";
  const category = req.query.category ? String(req.query.category) : null;
  const menu = await listMenu({ onlyAvailable, category });
  res.json({ menu, count: menu.length });
});

router.get("/frequent", async (req, res) => {
  const onlyAvailable = req.query.only_available === "true";
  const limit = req.query.limit ? Math.min(Math.max(Number(req.query.limit) || 10, 1), 25) : 10;
  const frequent_items = await getFrequentMenuItems({ limit, onlyAvailable });
  res.json({
    cache_key: "servox:menu:frequent",
    frequent_items,
    count: frequent_items.length,
  });
});

router.post("/items", async (req, res) => {
  const data = createMenuSchema.parse(req.body || {});
  const item = await createMenuItem(data);
  res.status(201).json({ status: "created", item });
});

router.put("/items/:itemId", async (req, res) => {
  const itemId = parseId(req.params.itemId);
  const data = updateMenuSchema.parse(req.body || {});
  const item = await updateMenuItem(itemId, data);
  res.json({ status: "updated", item });
});

router.patch("/items/:itemId/toggle-availability", async (req, res) => {
  const itemId = parseId(req.params.itemId);
  const item = await toggleMenuAvailability(itemId);
  res.json({ status: "success", item });
});

router.patch("/items/:itemId/stock", async (req, res) => {
  const itemId = parseId(req.params.itemId);
  const { stock_qty } = stockSchema.parse(req.body || {});
  const item = await updateMenuStock(itemId, stock_qty);
  res.json({ status: "updated", item });
});

router.delete("/items/:itemId", async (req, res) => {
  const itemId = parseId(req.params.itemId);
  const deleted = await deleteMenuItem(itemId);
  res.json({ status: "deleted", item: deleted });
});

module.exports = router;
