
const User = require("../models/user");

// Get user settings
const getSettings = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("settings");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: user.settings,
    });
  } catch (error) {
    console.error("Get settings error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch settings",
    });
  }
};

// Update user settings
const updateSettings = async (req, res) => {
  try {
    const {
      notifications,
      automaticSearchDetection,
      appearance,
    } = req.body;

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.settings) {
      user.settings = {};
    }

    if (notifications !== undefined) {
      if (
        typeof notifications !== "object" ||
        notifications === null ||
        Array.isArray(notifications)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid notification preferences",
        });
      }

      const allowedKeys = [
        "search",
        "recommendation",
        "extension",
        "account",
      ];

      for (const key of Object.keys(notifications)) {
        if (
          !allowedKeys.includes(key) ||
          typeof notifications[key] !== "boolean"
        ) {
          return res.status(400).json({
            success: false,
            message: `Invalid notification setting: ${key}`,
          });
        }
      }

      for (const key of allowedKeys) {
        if (notifications[key] !== undefined) {
          user.set(`settings.notifications.${key}`, notifications[key]);
        }
      }
    }

    if (automaticSearchDetection !== undefined) {
      if (typeof automaticSearchDetection !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "Automatic search detection must be true or false",
        });
      }

      user.set(
        "settings.automaticSearchDetection",
        automaticSearchDetection
      );
    }

    if (appearance !== undefined) {
      if (!["dark", "light"].includes(appearance)) {
        return res.status(400).json({
          success: false,
          message: "Appearance must be dark or light",
        });
      }

      user.set("settings.appearance", appearance);
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Settings updated successfully",
      data: user.settings,
    });
  } catch (error) {
    console.error("Update settings error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update settings",
    });
  }
};

module.exports = {
  getSettings,
  updateSettings,
};
