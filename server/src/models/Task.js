
import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

const activitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    userName: {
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
  { timestamps: true }
);

const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
      required: true,
    },
    columnId: {
      type: String,
      enum: ["todo", "progress", "done"],
      default: "todo",
      required: true,
    },
    orderIndex: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (tags) =>
          tags.every(
            (tag) =>
              typeof tag === "string" &&
              tag.trim().length > 0 &&
              tag.length <= 30
          ),
        message: "Tags must be non-empty strings of at most 30 characters",
      },
    },
    dueDate: {
      type: Date,
      default: null,
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
    activity: {
      type: [activitySchema],
      default: [],
    },
  },
  { timestamps: true, versionKey: false }
);

taskSchema.index({
  userId: 1,
  columnId: 1,
  orderIndex: 1,
});

const Task = mongoose.model("Task", taskSchema);

export default Task;
