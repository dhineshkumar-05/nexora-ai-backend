const { searchProductsService } = require("../services/productService");

const searchProductsController = async (req, res) => {
  try {
    const { query, platforms, includeSponsored } = req.body;

    if (typeof query !== "string" || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: "A valid product search query is required",
      });
    }

    const selectedPlatforms =
      Array.isArray(platforms) && platforms.length
        ? platforms
        : ["flipkart", "amazon", "meesho", "myntra"];

    const result = await searchProductsService(
      query.trim(),
      selectedPlatforms,
      { includeSponsored: includeSponsored !== false }
    );

    return res.status(200).json({
      success: true,
      message: "Products retrieved successfully",
      data: result.products,
      totalResults: result.totalResults,
      sources: result.sources,
    });
  } catch (error) {
    console.error("Product controller error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to fetch product results",
    });
  }
};

module.exports = { searchProductsController };