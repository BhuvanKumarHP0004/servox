const express = require("express");
const multer = require("multer");
const { z } = require("zod");
const {
  getActiveVenueProfile,
  updateVenueProfile,
  listVenueOffers,
  createVenueOffer,
  updateVenueOffer,
  deleteVenueOffer,
  listPlaybookRules,
  upsertPlaybookRule,
  uploadCustomMenu,
} = require("../services/customizationService");
const { listGuestMemoryBlocks } = require("../agent/conversationalMemory");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const profileSchema = z.object({
  venue_name: z.string().min(1).max(160).optional(),
  venue_type: z.string().min(1).max(60).optional(),
  cuisine_focus: z.string().min(1).max(240).optional(),
  brand_tone: z.string().min(1).optional(),
  greeting_style: z.string().min(1).optional(),
  loyalty_hook: z.string().min(1).optional(),
  custom_questions: z.array(z.string().min(1)).optional(),
});

const offerSchema = z.object({
  title: z.string().min(2).max(160),
  offer_type: z
    .enum(["COMBO", "PAIRING", "UPGRADE", "SCARCITY", "LOYALTY", "CHEF_SPECIAL", "VALUE_DEAL", "HAPPY_HOUR"])
    .optional()
    .default("PAIRING"),
  trigger_category: z.string().max(80).nullable().optional(),
  trigger_item_id: z.number().int().positive().nullable().optional(),
  upsell_item_id: z.number().int().positive().nullable().optional(),
  combo_items: z.array(z.unknown()).optional().default([]),
  promo_price_inr: z.number().nonnegative().nullable().optional(),
  discount_inr: z.number().nonnegative().optional().default(0),
  pitch_script: z.string().min(3),
  time_window: z.enum(["ALL_DAY", "MORNING", "AFTERNOON", "EVENING"]).optional().default("ALL_DAY"),
  min_group_size: z.number().int().min(1).max(20).optional().default(1),
  priority: z.number().int().min(1).max(100).optional().default(10),
  is_active: z.boolean().optional().default(true),
});

const playbookUpdateSchema = z.object({
  section: z.enum(["SIGNAL", "DISCOVERY", "UPSELL", "CLARIFYING", "OBJECTION", "CLOSING"]).optional(),
  title: z.string().min(2).max(140).optional(),
  trigger_condition: z.string().min(1).max(120).optional(),
  strategy: z.string().min(2).optional(),
  sample_script: z.string().min(2).optional(),
  is_active: z.boolean().optional(),
});

function parseId(raw) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    const err = new Error("Invalid numeric ID");
    err.statusCode = 400;
    throw err;
  }
  return num;
}

// Venue Customization Profile (Hotel/Restaurant/Cafe identity, tone, custom questions)
router.get("/admin/customization/profile", async (_req, res) => {
  const [profile, offers, playbook] = await Promise.all([
    getActiveVenueProfile(),
    listVenueOffers({ activeOnly: false }),
    listPlaybookRules({ activeOnly: false }),
  ]);
  res.json({
    profile,
    active_offers_count: offers.filter((o) => o.is_active).length,
    total_offers_count: offers.length,
    playbook_rules_count: playbook.length,
  });
});

router.put("/admin/customization/profile", async (req, res) => {
  const data = profileSchema.parse(req.body || {});
  const profile = await updateVenueProfile(data);
  res.json({ status: "updated", profile });
});

// Upload a customized hotel/restaurant menu via JSON OR Menu Card Photo (multipart file, base64, or image_url)
function maybeParseUploadField(val) {
  if (typeof val !== "string") return val;
  try {
    return JSON.parse(val);
  } catch {
    return val;
  }
}

router.post(
  "/admin/customization/menu-upload",
  upload.single("menu_photo"),
  async (req, res) => {
    const body = req.body || {};
    const uploadedFile = req.file || null;
    const imageBase64 = uploadedFile
      ? uploadedFile.buffer.toString("base64")
      : body.image_base64 || null;
    const imageMimeType = uploadedFile
      ? uploadedFile.mimetype
      : body.image_mime_type || "image/jpeg";

    const items = maybeParseUploadField(body.items);
    const offers = maybeParseUploadField(body.offers);
    const customQuestions = maybeParseUploadField(body.custom_questions);
    const autoGenerateOffers =
      body.auto_generate_offers === undefined
        ? true
        : body.auto_generate_offers === true || body.auto_generate_offers === "true";

    const result = await uploadCustomMenu({
      mode: body.mode || "upsert",
      sourceType: body.source_type || (uploadedFile || body.image_base64 || body.image_url ? "PHOTO_VISION" : "JSON_IMPORT"),
      venueName: body.venue_name || null,
      venueType: body.venue_type || null,
      cuisineFocus: body.cuisine_focus || null,
      items: Array.isArray(items) ? items : null,
      offers: Array.isArray(offers) ? offers : null,
      customQuestions: Array.isArray(customQuestions) ? customQuestions : null,
      imageBase64,
      imageMimeType,
      imageUrl: body.image_url || null,
      autoGenerateOffers,
    });

    res.status(201).json(result);
  }
);

// Dynamic Venue Offers (combos, pairings, upgrades, scarcity, loyalty)
router.get("/admin/customization/offers", async (req, res) => {
  const activeOnly = req.query.active_only === "true";
  const timeWindow = req.query.time_window ? String(req.query.time_window) : null;
  const offers = await listVenueOffers({ activeOnly, timeWindow });
  res.json({ offers, count: offers.length });
});

router.post("/admin/customization/offers", async (req, res) => {
  const data = offerSchema.parse(req.body || {});
  const offer = await createVenueOffer(data);
  res.status(201).json({ status: "created", offer });
});

router.patch("/admin/customization/offers/:offerId", async (req, res) => {
  const offerId = parseId(req.params.offerId);
  const patch = offerSchema.partial().parse(req.body || {});
  const offer = await updateVenueOffer(offerId, patch);
  res.json({ status: "updated", offer });
});

router.delete("/admin/customization/offers/:offerId", async (req, res) => {
  const offerId = parseId(req.params.offerId);
  const deleted = await deleteVenueOffer(offerId);
  res.json({ status: "deleted", offer: deleted });
});

// 50-Item Virtual Waiter Playbook Rules & Custom Questions
router.get("/admin/customization/playbook", async (req, res) => {
  const section = req.query.section ? String(req.query.section) : null;
  const activeOnly = req.query.active_only === "true";
  const rules = await listPlaybookRules({ section, activeOnly });
  res.json({ rules, count: rules.length });
});

router.put("/admin/customization/playbook/:ruleNumber", async (req, res) => {
  const ruleNumber = parseId(req.params.ruleNumber);
  const data = playbookUpdateSchema.parse(req.body || {});
  const rule = await upsertPlaybookRule(ruleNumber, data);
  res.json({ status: "updated", rule });
});

router.post("/admin/customization/playbook", async (req, res) => {
  const createSchema = playbookUpdateSchema.extend({
    rule_number: z.number().int().min(1),
    section: z.enum(["SIGNAL", "DISCOVERY", "UPSELL", "CLARIFYING", "OBJECTION", "CLOSING"]),
    title: z.string().min(2).max(140),
    strategy: z.string().min(2),
    sample_script: z.string().min(2),
  });
  const data = createSchema.parse(req.body || {});
  const rule = await upsertPlaybookRule(data.rule_number, data);
  res.status(201).json({ status: "created", rule });
});

// Admin view of persisted Conversational Memory Blocks across guests & tables
router.get("/admin/memory-blocks", async (req, res) => {
  const limit = req.query.limit ? Math.min(Math.max(Number(req.query.limit) || 30, 1), 100) : 30;
  const blocks = await listGuestMemoryBlocks({ limit });
  res.json({ memory_blocks: blocks, count: blocks.length });
});

module.exports = router;
