
import express from "express";

import protect from "../middleware/authMiddleware.js";

import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  moveTask,
  addComment,
  getTaskActivity,
} from "../controllers/taskController.js";

const router = express.Router();

router.use(protect);

router.route("/")
  .get(getTasks)
  .post(createTask);

// Task comments and activity
router.post("/:id/comments", addComment);
router.get("/:id/activity", getTaskActivity);

// Move or reorder task
router.patch("/:id/move", moveTask);

// Update or delete task
router.route("/:id")
  .put(updateTask)
  .delete(deleteTask);

export default router;
