
const User = require("../models/user");
const BrowserSearch = require("../models/BrowserSearch");

// Get admin dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalSearches,
      totalAdmins,
      categoryStats,
      recentUsers,
      recentSearches,
    ] = await Promise.all([
      // Total registered users (exclude admins)
      User.countDocuments({ role: "user" }),

      // Total browser searches
      BrowserSearch.countDocuments(),

      // Total administrator accounts
      User.countDocuments({ role: "admin" }),

      // Category-wise search statistics
      BrowserSearch.aggregate([
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
          },
        },
        {
          $sort: { count: -1 },
        },
      ]),

      // Latest 5 registered users
      User.find({ role: "user" })
        .select("username email createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      // Latest 5 browser searches
      BrowserSearch.find()
        .populate("userId", "username email")
        .select("query category source searchedAt userId")
        .sort({ searchedAt: -1 })
        .limit(5)
        .lean(),
    ]);

    // Send dashboard statistics
    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalSearches,
        totalAdmins,
        categoryStats,
        recentUsers,
        recentSearches,
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load dashboard statistics.",
    });
  }
};

module.exports = {
  getDashboardStats,
};
