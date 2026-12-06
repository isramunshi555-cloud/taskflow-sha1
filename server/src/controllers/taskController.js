
import mongoose from "mongoose";
import Task from "../models/Task.js";
import Activity from "../models/Activity.js";
import Board from "../models/Board.js";

const VALID_COLUMNS = ["todo", "progress", "done"];
const VALID_PRIORITIES = ["Low", "Medium", "High"];

const isValidId = (id) => mongoose.isValidObjectId(id);

const logActivity = async (task, user, action, details = "") => {
  try {
    await Activity.create({
      ownerId: user._id,
      taskId: task._id,
      actorId: user._id,
      actorName: user.name,
      action,
      details,
    });
  } catch (error) {
    console.error("Activity logging failed:", error.message);
  }
};

const validateDueDate = (value) => {
  if (value === null || value === "") {
    return { valid: true, date: null };
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return { valid: false };
  }

  return { valid: true, date };
};

const validateTags = (tags) => {
  if (!Array.isArray(tags)) {
    return { valid: false };
  }

  const normalizedTags = tags.map((tag) =>
    typeof tag === "string" ? tag.trim() : tag
  );

  const valid = normalizedTags.every(
    (tag) =>
      typeof tag === "string" &&
      tag.length > 0 &&
      tag.length <= 30
  );

  return {
    valid,
    tags: [...new Set(normalizedTags)],
  };
};

// GET all tasks belonging to logged-in user
export const getTasks = async (req, res, next) => {
  try {
    const [tasks, board] = await Promise.all([
      Task.find({ userId: req.user._id }).sort({
        columnId: 1,
        orderIndex: 1,
        createdAt: 1,
      }),
      Board.findOneAndUpdate(
        { userId: req.user._id },
        { $setOnInsert: { revision: 0 } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ),
    ]);

    res.status(200).json({
      success: true,
      message: "Tasks fetched successfully",
      data: tasks,
      revision: board.revision,
    });
  } catch (error) {
    next(error);
  }
};

// CREATE task
export const createTask = async (req, res, next) => {
  try {
    const {
      title,
      description,
      priority,
      columnId,
      dueDate,
      tags,
    } = req.body;

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Task title is required",
      });
    }

    if (!columnId || !VALID_COLUMNS.includes(columnId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task column",
      });
    }

    if (
      priority !== undefined &&
      !VALID_PRIORITIES.includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task priority",
      });
    }

    if (
      description !== undefined &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be a string",
      });
    }

    let parsedDueDate = null;

    if (dueDate !== undefined) {
      const result = validateDueDate(dueDate);

      if (!result.valid) {
        return res.status(400).json({
          success: false,
          message: "Invalid due date",
        });
      }

      parsedDueDate = result.date;
    }

    let parsedTags = [];

    if (tags !== undefined) {
      const result = validateTags(tags);

      if (!result.valid) {
        return res.status(400).json({
          success: false,
          message:
            "Tags must be non-empty strings of at most 30 characters",
        });
      }

      parsedTags = result.tags;
    }

    const lastTask = await Task.findOne({
      userId: req.user._id,
      columnId,
    }).sort({ orderIndex: -1 });

    const orderIndex = lastTask
      ? lastTask.orderIndex + 1
      : 0;

    const task = await Task.create({
      userId: req.user._id,
      title: title.trim(),
      description,
      priority,
      columnId,
      orderIndex,
      dueDate: parsedDueDate,
      tags: parsedTags,
    });

    await logActivity(
      task,
      req.user,
      "created",
      `Created task "${task.title}".`
    );

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE task
export const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    const {
      title,
      description,
      priority,
      dueDate,
      tags,
    } = req.body;

    const updates = {};

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Task title cannot be empty",
        });
      }

      updates.title = title.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string") {
        return res.status(400).json({
          success: false,
          message: "Description must be a string",
        });
      }

      updates.description = description;
    }

    if (priority !== undefined) {
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task priority",
        });
      }

      updates.priority = priority;
    }

    if (dueDate !== undefined) {
      const result = validateDueDate(dueDate);

      if (!result.valid) {
        return res.status(400).json({
          success: false,
          message: "Invalid due date",
        });
      }

      updates.dueDate = result.date;
    }

    if (tags !== undefined) {
      const result = validateTags(tags);

      if (!result.valid) {
        return res.status(400).json({
          success: false,
          message:
            "Tags must be non-empty strings of at most 30 characters",
        });
      }

      updates.tags = result.tags;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const task = await Task.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const dueDateChanged =
      dueDate !== undefined &&
      String(task.dueDate || "") !==
        String(updates.dueDate || "");

    const previousTitle = task.title;

    Object.assign(task, updates);

    await task.save();

    if (dueDateChanged) {
      await logActivity(
        task,
        req.user,
        "due_date_changed",
        updates.dueDate
          ? `Due date set for "${task.title}".`
          : `Due date removed from "${task.title}".`
      );
    } else {
      await logActivity(
        task,
        req.user,
        "updated",
        `Updated task "${previousTitle}".`
      );
    }

    res.status(200).json({
      success: true,
      message: "Task updated successfully",
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE task
export const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    const task = await Task.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    await logActivity(
      task,
      req.user,
      "deleted",
      `Deleted task "${task.title}".`
    );

    await task.deleteOne();

    const remainingTasks = await Task.find({
      userId: req.user._id,
      columnId: task.columnId,
    }).sort({
      orderIndex: 1,
      createdAt: 1,
    });

    const operations = remainingTasks.map((item, index) => ({
      updateOne: {
        filter: {
          _id: item._id,
          userId: req.user._id,
        },
        update: {
          $set: { orderIndex: index },
        },
      },
    }));

    if (operations.length > 0) {
      await Task.bulkWrite(operations);
    }

    res.status(200).json({
      success: true,
      message: "Task deleted successfully",
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// MOVE or REORDER task
export const moveTask = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;
    const { destinationColumn, destinationIndex, expectedRevision } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: "Invalid task ID" });
    }

    if (!VALID_COLUMNS.includes(destinationColumn)) {
      return res.status(400).json({ success: false, message: "Invalid destination column" });
    }

    if (!Number.isInteger(destinationIndex) || destinationIndex < 0) {
      return res.status(400).json({ success: false, message: "Invalid destination index" });
    }

    if (!Number.isInteger(expectedRevision) || expectedRevision < 0) {
      return res.status(400).json({
        success: false,
        message: "A valid board revision is required. Reload the board and try again.",
      });
    }

    const userId = req.user._id;
    await Board.updateOne(
      { userId },
      { $setOnInsert: { revision: 0 } },
      { upsert: true }
    );

    let movedTask = null;
    let revisionAfterMove = null;
    let activityDetails = null;

    await session.withTransaction(async () => {
      const board = await Board.findOne({ userId }).session(session);

      if (!board || board.revision !== expectedRevision) {
        const conflict = new Error("The board changed in another request. The latest board has been loaded; try your move again.");
        conflict.statusCode = 409;
        throw conflict;
      }

      const task = await Task.findOne({ _id: id, userId }).session(session);

      if (!task) {
        const notFound = new Error("Task not found");
        notFound.statusCode = 404;
        throw notFound;
      }

      const sourceColumn = task.columnId;
      const sourceTasks = await Task.find({
        userId,
        columnId: sourceColumn,
        _id: { $ne: task._id },
      }).sort({ orderIndex: 1, createdAt: 1 }).session(session);

      const destinationTasks = sourceColumn === destinationColumn
        ? sourceTasks
        : await Task.find({ userId, columnId: destinationColumn })
            .sort({ orderIndex: 1, createdAt: 1 })
            .session(session);

      const insertIndex = Math.min(destinationIndex, destinationTasks.length);
      destinationTasks.splice(insertIndex, 0, task);

      const operations = [];

      if (sourceColumn !== destinationColumn) {
        sourceTasks.forEach((item, index) => {
          operations.push({
            updateOne: {
              filter: { _id: item._id, userId },
              update: { $set: { orderIndex: index } },
            },
          });
        });
      }

      destinationTasks.forEach((item, index) => {
        operations.push({
          updateOne: {
            filter: { _id: item._id, userId },
            update: { $set: { columnId: destinationColumn, orderIndex: index } },
          },
        });
      });

      if (operations.length) {
        await Task.bulkWrite(operations, { session, ordered: true });
      }

      const revisionUpdate = await Board.updateOne(
        { userId, revision: expectedRevision },
        { $inc: { revision: 1 } },
        { session }
      );

      if (revisionUpdate.modifiedCount !== 1) {
        const conflict = new Error("The board changed in another request. Reload and try again.");
        conflict.statusCode = 409;
        throw conflict;
      }

      movedTask = await Task.findOne({ _id: task._id, userId }).session(session);
      revisionAfterMove = expectedRevision + 1;

      if (sourceColumn !== destinationColumn) {
        activityDetails = `Moved "${task.title}" from ${sourceColumn} to ${destinationColumn}.`;
      }
    });

    if (activityDetails && movedTask) {
      await logActivity(movedTask, req.user, "moved", activityDetails);
    }

    return res.status(200).json({
      success: true,
      message: "Task moved successfully",
      data: movedTask,
      revision: revisionAfterMove,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    return next(error);
  } finally {
    await session.endSession();
  }
};

// ADD comment to task
export const addComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot be empty",
      });
    }

    if (text.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot exceed 1000 characters",
      });
    }

    const task = await Task.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    task.comments.push({
      userId: req.user._id,
      authorName: req.user.name,
      text: text.trim(),
    });

    await task.save();

    await logActivity(
      task,
      req.user,
      "commented",
      `Added a comment to "${task.title}".`
    );

    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      data: task.comments[task.comments.length - 1],
    });
  } catch (error) {
    next(error);
  }
};

// GET task activity history
export const getTaskActivity = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    const task = await Task.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const activities = await Activity.find({
      taskId: id,
      ownerId: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "Task activity fetched successfully",
      data: activities,
    });
  } catch (error) {
    next(error);
  }
};
