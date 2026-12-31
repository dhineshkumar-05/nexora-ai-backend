
const express = require("express");

const {
  signup,
  login,
  profile,
  updateProfile,
} = require("../controllers/authController");

const {
  getSettings,
  updateSettings,
} = require("../controllers/settingsController");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/signup", signup);

router.post("/login", login);

router.get("/profile", authMiddleware, profile);

router.put("/profile", authMiddleware, updateProfile);

router.get("/settings", authMiddleware, getSettings);

router.put("/settings", authMiddleware, updateSettings);

module.exports = router;
