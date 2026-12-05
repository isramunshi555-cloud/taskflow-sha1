
import mongoose from "mongoose";

const boardSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: "main-board",
    },
    revision: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Board = mongoose.model("Board", boardSchema);

export default Board;
