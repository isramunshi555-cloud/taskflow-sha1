
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import connectDB from "./src/config/db.js";
import User from "./src/models/User.js";
import Task from "./src/models/Task.js";

const migrateTasks = async () => {
  try {
    await connectDB();

    const user = await User.findOne({
      email: "testuser@example.com",
    });

    if (!user) {
      throw new Error("Original test user not found");
    }

    const result = await Task.updateMany(
      {
        $or: [
          { userId: { $exists: false } },
          { userId: null },
        ],
      },
      {
        $set: {
          userId: user._id,
        },
      }
    );

    console.log("Task migration completed successfully");
    console.log(`Assigned user: ${user.email}`);
    console.log(`Tasks migrated: ${result.modifiedCount}`);
  } catch (error) {
    console.error("Task migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

migrateTasks();
