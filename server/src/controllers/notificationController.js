
import mongoose from "mongoose";
import Notification from "../models/Notification.js";

// CREATE NOTIFICATION
export const createNotification = async (req, res, next) => {
  try {
    const { type, title, message } = req.body;

    const allowedTypes = [
      "created",
      "updated",
      "moved",
      "deleted",
      "commented",
      "due_date_changed",
    ];

    if (!type || !allowedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification type",
      });
    }

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 120
    ) {
      return res.status(400).json({
        success: false,
        message: "Title is required and must be under 120 characters",
      });
    }

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Message is required and must be under 500 characters",
      });
    }

    const notification = await Notification.create({
      userId: req.user._id,
      type,
      title: title.trim(),
      message: message.trim(),
    });

    res.status(201).json({
      success: true,
      data: notification,
    });
  } catch (error) {
    next(error);
  }
};

// GET ALL NOTIFICATIONS
export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      userId: req.user._id,
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    res.status(200).json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    next(error);
  }
};

// MARK ONE NOTIFICATION AS READ
export const markNotificationRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: id,
        userId: req.user._id,
      },
      {
        $set: { read: true },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    res.status(200).json({
      success: true,
      data: notification,
    });
  } catch (error) {
    next(error);
  }
};

// MARK ALL NOTIFICATIONS AS READ
export const markAllNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      {
        userId: req.user._id,
        read: false,
      },
      {
        $set: { read: true },
      }
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read",
    });
  } catch (error) {
    next(error);
  }
};

// CLEAR ALL NOTIFICATIONS
export const clearNotifications = async (req, res, next) => {
  try {
    await Notification.deleteMany({
      userId: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: "All notifications cleared",
    });
  } catch (error) {
    next(error);
  }
};
