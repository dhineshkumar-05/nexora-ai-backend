
const mongoose = require("mongoose");

const browserSearchSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    query: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
  type: String,
  enum: [
    "movies",
    "jobs",
    "courses",
    "products",
    "music",
    "recipes",
    "books",
    "general",
  ],
  default: "general",
},
    source: {
      type: String,
      default: "Google",
    },
    pageUrl: {
      type: String,
      default: "",
    },
    searchedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BrowserSearch", browserSearchSchema);
