
const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const { protect, adminOnly } = require("../middleware/authMiddleware");
const { chatWithAI } = require("../controllers/aiController");

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI requests. Please try again later.",
  },
});

router.use(protect, adminOnly, aiLimiter);

router.post("/chat", chatWithAI);

module.exports = router;
