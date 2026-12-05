
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import connectDB from "./config/db.js";
import User from "./models/User.js";
import Task from "./models/Task.js";
import Activity from "./models/Activity.js";
import Notification from "./models/Notification.js";
import Board from "./models/Board.js";

const DEMO_USER = {
  name: "TaskFlow Demo",
  email: "demo@taskflow.com",
  password: "Demo@12345",
};

const sampleTasks = [
  {
    title: "Design the dashboard UI",
    description: "Create a clean and responsive dashboard layout.",
    priority: "High",
    columnId: "todo",
    tags: ["Design", "Frontend"],
  },
  {
    title: "Set up authentication",
    description: "Implement secure login and registration.",
    priority: "High",
    columnId: "todo",
    tags: ["Backend", "Security"],
  },
  {
    title: "Write project documentation",
    description: "Prepare README and technical documentation.",
    priority: "Low",
    columnId: "todo",
    tags: ["Documentation"],
  },
  {
    title: "Build task management API",
    description: "Implement CRUD endpoints for task management.",
    priority: "High",
    columnId: "progress",
    tags: ["Backend", "API"],
  },
  {
    title: "Implement notification system",
    description: "Add persistent notifications for task activities.",
    priority: "Medium",
    columnId: "progress",
    tags: ["Backend", "Notifications"],
  },
  {
    title: "Improve responsive design",
    description: "Optimize layouts for mobile and tablet screens.",
    priority: "Medium",
    columnId: "progress",
    tags: ["Frontend", "UI"],
  },
  {
    title: "Create database models",
    description: "Define MongoDB schemas and indexes.",
    priority: "High",
    columnId: "done",
    tags: ["Database", "Backend"],
  },
  {
    title: "Initialize React application",
    description: "Set up the Vite React application.",
    priority: "Low",
    columnId: "done",
    tags: ["Frontend", "Setup"],
  },
  {
    title: "Configure project dependencies",
    description: "Install and configure required packages.",
    priority: "Medium",
    columnId: "done",
    tags: ["Setup"],
  },
];

const seedDatabase = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from server/.env");
    }

    await connectDB();

    console.log("Resetting existing database data...");

    // Reset application collections.
    await Promise.all([
      Task.deleteMany({}),
      Activity.deleteMany({}),
      Notification.deleteMany({}),
      User.deleteMany({}),
      Board.deleteMany({}),
    ]);

    console.log("Creating demo user...");

    const hashedPassword = await bcrypt.hash(
      DEMO_USER.password,
      12
    );

    const user = await User.create({
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      password: hashedPassword,
    });

    console.log("Creating sample tasks...");

    const tasksToInsert = sampleTasks.map((task, index) => ({
      ...task,
      userId: user._id,
      orderIndex: index,
    }));

    await Task.insertMany(tasksToInsert);

    // Create the main board.
    await Board.create({
      _id: "main-board",
      revision: 0,
    });

    console.log("\n================================");
    console.log("DATABASE SEEDED SUCCESSFULLY");
    console.log("================================");
    console.log(`Demo Email: ${DEMO_USER.email}`);
    console.log(`Demo Password: ${DEMO_USER.password}`);
    console.log(`Total Tasks: ${sampleTasks.length}`);
    console.log("Todo: 3");
    console.log("In Progress: 3");
    console.log("Done: 3");
    console.log("================================\n");

    await mongoose.disconnect();
    process.exitCode = 0;
  } catch (error) {
    console.error("\nDatabase seeding failed:", error.message);

    await mongoose.disconnect().catch(() => {});
    process.exitCode = 1;
  }
};

seedDatabase();
