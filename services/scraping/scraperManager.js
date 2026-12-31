const { chromium } = require("playwright");

const {
  PLATFORMS,
  scrapeProductsFromPlatform,
} = require("./productScraper");

// Meesho and Myntra are turned off for now (they block automated browsers).
const DEFAULT_PLATFORMS = ["flipkart", "amazon"];

const searchProducts = async (
  query,
  selectedPlatforms = DEFAULT_PLATFORMS,
  options = {}
) => {
  if (!query || typeof query !== "string" || !query.trim()) {
    throw new Error("A valid product search query is required");
  }

  const platforms = selectedPlatforms.filter((platform) =>
    Object.prototype.hasOwnProperty.call(PLATFORMS, platform)
  );

  if (!platforms.length) {
    throw new Error("No valid shopping platforms selected");
  }

  const { includeSponsored = true } = options;

  let browser;

  try {
    browser = await chromium.launch({ headless: true });

    const results = await Promise.allSettled(
      platforms.map((platform) =>
        scrapeProductsFromPlatform(platform, query.trim(), browser, {
          includeSponsored,
        })
      )
    );

    const products = results.flatMap((result) =>
      result.status === "fulfilled" ? result.value : []
    );

    return {
      query: query.trim(),
      totalResults: products.length,
      products,
      sources: platforms,
    };
  } catch (error) {
    console.error("Product scraper manager error:", error.message);
    throw new Error("Unable to search products");
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};

module.exports = { searchProducts };