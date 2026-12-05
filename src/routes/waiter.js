const express = require("express");
const { z } = require("zod");
const {
  subscribeWaiterStream,
  listWaiterTasks,
  createWaiterTask,
  updateWaiterTaskStatus,
  getWaiterFloorView,
} = require("../services/waiterService");

const router = express.Router();

const createTaskSchema = z.object({
  table_number: z.number().int().min(1).max(30),
  task_type: z
    .enum(["SERVE_ORDER", "ASSISTANCE", "WATER_REFILL", "BILL_REQUEST", "CUSTOM"])
    .default("ASSISTANCE"),
  order_id: z.number().int().positive().nullable().optional().default(null),
  call_room_name: z.string().max(120).nullable().optional().default(null),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
  notes: z.string().optional().default(""),
  assigned_waiter: z.string().max(80).nullable().optional().default(null),
});

const updateTaskStatusSchema = z.object({
  status: z.enum(["PENDING", "ACKNOWLEDGED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]),
  assigned_waiter: z.string().max(80).optional(),
});

function parseId(raw, label = "taskId") {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    const err = new Error(`Invalid ${label}`);
    err.statusCode = 400;
    throw err;
  }
  return id;
}

router.get("/stream", (req, res) => {
  subscribeWaiterStream(req, res);
});

router.get("/tasks", async (req, res) => {
  const status = req.query.status ? String(req.query.status) : null;
  const tableNumber = req.query.table_number ? parseId(req.query.table_number, "table_number") : null;
  const limit = req.query.limit ? parseId(req.query.limit, "limit") : 50;
  const tasks = await listWaiterTasks({ status, tableNumber, limit });
  res.json({ tasks, count: tasks.length });
});

router.post("/tasks", async (req, res) => {
  const payload = createTaskSchema.parse(req.body || {});
  const task = await createWaiterTask(payload);
  res.status(201).json({ status: "created", task });
});

router.post("/call", async (req, res) => {
  const payload = createTaskSchema.parse(req.body || {});
  const task = await createWaiterTask(payload);
  res.status(201).json({ status: "dispatched", task });
});

router.patch("/tasks/:taskId/status", async (req, res) => {
  const taskId = parseId(req.params.taskId);
  const body = updateTaskStatusSchema.parse(req.body || {});
  const task = await updateWaiterTaskStatus(taskId, body);
  res.json({ status: "success", task });
});

router.get("/tables", async (_req, res) => {
  const tables = await getWaiterFloorView();
  res.json({ tables, count: tables.length });
});

module.exports = router;
