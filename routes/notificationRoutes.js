
const express = require("express");

const {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearAllNotifications,
} = require("../controllers/notificationController");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Get all notifications
router.get("/", authMiddleware, getNotifications);

// Mark all notifications as read
router.patch("/read-all", authMiddleware, markAllNotificationsRead);

// Mark one notification as read
router.patch("/:id/read", authMiddleware, markNotificationRead);

// Delete one notification
router.delete("/:id", authMiddleware, deleteNotification);

// Delete all notifications
router.delete("/", authMiddleware, clearAllNotifications);

module.exports = router;
