
import express from "express";

import {
  createNotification,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  clearNotifications,
} from "../controllers/notificationController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// All notification routes require authentication
router.use(protect);

// Create a notification
router.post("/", createNotification);

// Get all notifications
router.get("/", getNotifications);

// Mark all notifications as read
router.patch("/read-all", markAllNotificationsRead);

// Mark one notification as read
router.patch("/:id/read", markNotificationRead);

// Delete all notifications
router.delete("/", clearNotifications);

export default router;
