import mongoose from "mongoose";
import Notification from "./Notification.js";

const activitySchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
    },
    action: {
      type: String,
      enum: [
        "created",
        "updated",
        "moved",
        "deleted",
        "commented",
        "due_date_changed",
      ],
      required: true,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  { timestamps: true, versionKey: false }
);

activitySchema.index({ ownerId: 1, taskId: 1, createdAt: -1 });

// Automatically create a notification when activity is saved
activitySchema.post("save", async function (doc) {
  const titleByAction = {
    created: "Task created",
    updated: "Task updated",
    moved: "Task moved",
    deleted: "Task deleted",
    commented: "New comment",
    due_date_changed: "Due date changed",
  };

  try {
    await Notification.create({
      userId: doc.ownerId,
      type: doc.action,
      title: titleByAction[doc.action] || "Task activity",
      message: doc.details || "A task was updated.",
    });
  } catch (error) {
    console.error("Notification creation failed:", error.message);
  }
});

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;