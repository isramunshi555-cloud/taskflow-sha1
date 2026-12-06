import mongoose from "mongoose";

const boardSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    revision: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
  },
  { timestamps: true, versionKey: false }
);

const Board = mongoose.model("Board", boardSchema);

export default Board;
