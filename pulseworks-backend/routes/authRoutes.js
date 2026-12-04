
const express = require("express");

const router = express.Router();

// Controllers
const {
    registerUser,
    loginUser,
    logoutUser
} = require("../controllers/authController");

// Validation middleware
const validate = require("../middleware/validateMiddleware");

// Zod schemas
const {
    registerSchema,
    loginSchema
} = require("../validators/authValidator");

// Authentication middleware
const { protect } = require("../middleware/authMiddleware");

// REGISTER
router.post(
    "/register",
    validate(registerSchema),
    registerUser
);

// LOGIN
router.post(
    "/login",
    validate(loginSchema),
    loginUser
);

// LOGOUT
router.post(
    "/logout",
    protect,
    logoutUser
);

module.exports = router;
