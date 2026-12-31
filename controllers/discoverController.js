const {
  searchByCategory,
  isSupportedCategory,
} = require("../services/discoverService");

const discoverSearchController = async (req, res) => {
  try {
    const { category } = req.params;
    const { query } = req.body;

    if (!isSupportedCategory(category)) {
      return res.status(404).json({
        success: false,
        message: "Unknown category",
      });
    }

    if (typeof query !== "string" || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: "A valid search query is required",
      });
    }

    const items = await searchByCategory(category, query.trim());

    return res.status(200).json({
      success: true,
      message: "Results retrieved successfully",
      category,
      data: items,
      totalResults: items.length,
    });
  } catch (error) {
    console.error("Discover controller error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to fetch results right now. Please try again.",
    });
  }
};

module.exports = {
  discoverSearchController,
};