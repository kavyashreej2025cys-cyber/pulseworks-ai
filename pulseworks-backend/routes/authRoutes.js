const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser
} = require("../controllers/authController");

const validate = require("../middleware/validateMiddleware");

const {
    registerSchema,
    loginSchema
} = require("../validators/authValidator");

// Register
router.post(
    "/register",
    validate(registerSchema),
    registerUser
);

// Login
router.post(
    "/login",
    validate(loginSchema),
    loginUser
);

router.get("/test", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Authentication routes are working!"
    });
});

module.exports = router;