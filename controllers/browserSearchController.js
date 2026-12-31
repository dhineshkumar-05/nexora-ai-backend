const BrowserSearch = require("../models/BrowserSearch");

// Basic keyword-based category detection.
// We can improve this classification later.
const detectCategory = (query) => {
  const text = query.toLowerCase();

  const keywords = {
    movies: [
      "movie",
      "movies",
      "film",
      "films",
      "cinema",
      "actor",
      "actress",
      "trailer",
      "imdb",
      "tmdb",
      "watch",
      "web series",
    ],
    jobs: [
      "job",
      "jobs",
      "career",
      "hiring",
      "vacancy",
      "internship",
      "recruitment",
      "salary",
      "developer job",
    ],
    courses: [
      "course",
      "courses",
      "tutorial",
      "learn",
      "certification",
      "training",
      "bootcamp",
      "classes",
    ],
    products: [
      "buy",
      "price",
      "shopping",
      "product",
      "products",
      "laptop",
      "mobile",
      "smartphone",
      "headphones",
      "best phone",
      "best laptop",
      "under ₹",
      "under rs",
    ],
    recipes: [
      "recipe",
      "recipes",
      "cook",
      "cooking",
      "biryani",
      "how to make",
      "chicken",
      "paneer",
      "dessert",
      "snack",
    ],
    music: ["song", "songs", "lyrics", "album", "music", "singer", "playlist"],
    books: ["book", "books", "novel", "author", "ebook", "read online"],
  };

  for (const [category, words] of Object.entries(keywords)) {
    if (words.some((word) => text.includes(word))) {
      return category;
    }
  }

  return "general";
};

const saveBrowserSearch = async (req, res) => {
  try {
    const { query, source, pageUrl, timestamp } = req.body;

    if (!query || typeof query !== "string" || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: "A valid search query is required",
      });
    }

    const cleanQuery = query.trim();

    if (cleanQuery.length > 300) {
      return res.status(400).json({
        success: false,
        message: "Search query is too long",
      });
    }

    const category = detectCategory(cleanQuery);

    const search = await BrowserSearch.create({
      userId: req.user.userId,
      query: cleanQuery,
      category,
      source: source === "Google" ? "Google" : "Browser",
      pageUrl:
        typeof pageUrl === "string" && pageUrl.startsWith("https://")
          ? pageUrl.slice(0, 2000)
          : "",
      searchedAt:
        timestamp && !Number.isNaN(Date.parse(timestamp))
          ? new Date(timestamp)
          : new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Browser search saved successfully",
      data: {
        id: search._id,
        query: search.query,
        category: search.category,
        searchedAt: search.searchedAt,
      },
    });
  } catch (error) {
    console.error("Browser search error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not save browser search",
    });
  }
};

module.exports = { saveBrowserSearch };
