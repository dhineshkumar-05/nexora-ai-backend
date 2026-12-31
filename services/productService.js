const { searchProducts } = require("./scraping/scraperManager");

const searchProductsService = async (
  query,
  platforms = ["flipkart", "amazon", "meesho", "myntra"],
  options = {}
) => {
  try {
    return await searchProducts(query, platforms, options);
  } catch (error) {
    console.error("Product service error:", error.message);
    throw new Error("Unable to retrieve product results");
  }
};

module.exports = { searchProductsService };
