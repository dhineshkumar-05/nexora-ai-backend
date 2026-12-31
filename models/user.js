const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    
    settings: {
      notifications: {
        search: {
          type: Boolean,
          default: true,
        },
        recommendation: {
          type: Boolean,
          default: true,
        },
        extension: {
          type: Boolean,
          default: true,
        },
        account: {
          type: Boolean,
          default: true,
        },
      },

      automaticSearchDetection: {
        type: Boolean,
        default: true,
      },

      appearance: {
        type: String,
        enum: ["dark", "light"],
        default: "dark",
      },
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("User", userSchema);
