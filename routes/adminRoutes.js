
const express = require("express");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const {
  getDashboardStats,
} = require("../controllers/adminController");

const router = express.Router();

// Verify admin access
router.get(
  "/verify",
  authMiddleware,
  adminMiddleware,
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Admin access verified successfully.",
      admin: req.user,
    });
  }
);

// Get dashboard statistics
router.get(
  "/dashboard",
  authMiddleware,
  adminMiddleware,
  getDashboardStats
);

module.exports = router;
