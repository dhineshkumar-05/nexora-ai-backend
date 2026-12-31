const BrowserSearch = require("../models/BrowserSearch");

const { searchMovies } = require("../services/tmdbService");
const { searchJobs } = require("../services/adzunaService");
const { searchCourses } = require("../services/courseService");
const { searchByCategory } = require("../services/discoverService");

const { createNotification } = require("./notificationController");

// Identify the category from the search query.
// Returns "general" when the query does not belong to any of our 7 categories.
const detectCategory = (query) => {
  const text = query.toLowerCase().trim();

  const keywords = {
    movies: [
      "movie", "movies", "film", "films", "actor", "actress",
      "trailer", "cinema", "netflix", "imdb", "tmdb", "web series",
    ],
    jobs: [
      "job", "jobs", "career", "hiring", "vacancy", "vacancies",
      "internship", "recruitment", "salary",
    ],
    courses: [
      "course", "courses", "tutorial", "learn", "learning",
      "training", "certification", "bootcamp", "classes",
    ],
    products: [
      "buy", "price", "laptop", "mobile", "phone", "smartphone",
      "headphones", "product", "products", "amazon", "iphone",
      "samsung", "best phone", "best laptop",
    ],
    recipes: [
      "recipe", "recipes", "cook", "cooking", "biryani",
      "how to make", "paneer", "dessert",
    ],
    music: [
      "song", "songs", "lyrics", "album", "music", "singer", "playlist",
    ],
    books: ["book", "books", "novel", "ebook", "read online"],
  };

  let bestCategory = "general";
  let bestScore = 0;

  for (const [category, words] of Object.entries(keywords)) {
    const score = words.reduce(
      (total, word) => total + (text.includes(word) ? 1 : 0),
      0
    );

    if (score > bestScore) {
      bestCategory = category;
      bestScore = score;
    }
  }

  return bestCategory;
};

// Save browser search history (only for supported categories)
const handleExtensionSearch = async (req, res) => {
  try {
    const { query, source, pageUrl, timestamp } = req.body;

    if (!query || typeof query !== "string" || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    const cleanQuery = query.trim();
    const category = detectCategory(cleanQuery);

    // Not one of our categories: do not save, do not notify, do not show.
    if (category === "general") {
      return res.status(200).json({
        success: true,
        ignored: true,
        message: "Not a supported category",
        data: { category },
      });
    }

    const savedSearch = await BrowserSearch.create({
      userId: req.user.userId,
      query: cleanQuery,
      category,
      source: source || "Google",
      pageUrl: pageUrl || "",
      searchedAt: timestamp ? new Date(timestamp) : new Date(),
    });

    console.log("Extension search saved:", savedSearch._id, category);

    try {
      await createNotification({
        userId: req.user.userId,
        title: "New Search Captured",
        message: `Your Google search "${cleanQuery}" was captured successfully.`,
        type: "search",
      });
    } catch (notificationError) {
      console.error("Search notification error:", notificationError.message);
    }

    return res.status(201).json({
      success: true,
      message: "Search saved successfully",
      data: savedSearch,
    });
  } catch (error) {
    console.error("Extension search error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save search",
    });
  }
};

// Get browser search history
const getBrowserSearchHistory = async (req, res) => {
  try {
    const { category } = req.query;

    const filter = {
      userId: req.user.userId,
    };

    if (category) {
      const allowedCategories = [
        "movies",
        "jobs",
        "courses",
        "products",
        "music",
        "recipes",
        "books",
        "general",
      ];

      if (!allowedCategories.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category",
        });
      }

      filter.category = category;
    }

    const searches = await BrowserSearch.find(filter).sort({
      searchedAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: searches.length,
      data: searches,
    });
  } catch (error) {
    console.error("Search history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve search history",
    });
  }
};

// Delete one browser search
const deleteBrowserSearch = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid search history ID",
      });
    }

    const deletedSearch = await BrowserSearch.findOneAndDelete({
      _id: id,
      userId: req.user.userId,
    });

    if (!deletedSearch) {
      return res.status(404).json({
        success: false,
        message: "Search history not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Search history deleted successfully",
    });
  } catch (error) {
    console.error("Delete search history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete search history",
    });
  }
};

// Clear all browser search history for logged-in user
const clearBrowserSearchHistory = async (req, res) => {
  try {
    const result = await BrowserSearch.deleteMany({
      userId: req.user.userId,
    });

    return res.status(200).json({
      success: true,
      message: "Search history cleared successfully",
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error("Clear search history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to clear search history",
    });
  }
};

// Get category-based recommendations
const getExtensionRecommendations = async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== "string" || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    const cleanQuery = query
      .trim()
      .replace(/\b(movies|movie|films|film)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();

    const category = detectCategory(query.trim());

    let recommendations = [];

    // MOVIES - TMDB API
    if (category === "movies") {
      if (!cleanQuery) {
        return res.status(200).json({
          success: true,
          category,
          data: [],
        });
      }

      const movies = await searchMovies(cleanQuery);

      recommendations = movies.slice(0, 5).map((movie) => ({
        id: movie.id,
        title: movie.title,
        overview: movie.overview,
        rating: movie.vote_average,
        poster: movie.poster_path
          ? `https://image.tmdb.org/t/p/w200${movie.poster_path}`
          : null,
      }));
    }

    // JOBS - Adzuna API
    else if (category === "jobs") {
      const jobs = await searchJobs(cleanQuery, "India");

      recommendations = jobs.slice(0, 5).map((job) => ({
        id: job.id,
        title: job.title,
        company: job.company?.display_name || "Company not specified",
        location: job.location?.display_name || "India",
        description: job.description || "",
        salaryMin: job.salary_min || null,
        salaryMax: job.salary_max || null,
        applyLink: job.redirect_url || "",
        postedDate: job.created || "",
      }));
    }

    // COURSES - Coursera API
    else if (category === "courses") {
      const response = await searchCourses(cleanQuery);

      const courses = Array.isArray(response)
        ? response
        : response?.results || response?.data?.results || [];

      recommendations = courses.slice(0, 5).map((course) => ({
        id: course.id || course.courseId || "",
        title: course.title || course.name || "Untitled Course",
        provider: course.provider || course.partner || "Coursera",
        rating: course.rating || null,
        ratingCount: course.ratingCount || 0,
        level: course.level || "",
        duration: course.duration || "",
        image: course.image || course.imageUrl || course.image_url || "",
        courseLink: course.courseLink || course.url || course.link || "",
        free: course.free ?? false,
        description: course.description || "",
        skills: course.skills || [],
      }));
    }

    // BOOKS, RECIPES, MUSIC - discoverService (Open Library, TheMealDB, iTunes)
    else if (["books", "recipes", "music"].includes(category)) {
      const discoverQuery = query
        .trim()
        .replace(
          /\b(books|book|novels|novel|ebook|recipes|recipe|songs|song|lyrics|music|how to make)\b/gi,
          ""
        )
        .replace(/\s+/g, " ")
        .trim();

      if (!discoverQuery) {
        return res.status(200).json({
          success: true,
          category,
          data: [],
        });
      }

      const items = await searchByCategory(category, discoverQuery);

      recommendations = items.slice(0, 5);
    }

    // PRODUCTS: saved to history, nothing shown in Google yet.
    // GENERAL: ignored completely.
    else {
      return res.status(200).json({
        success: true,
        ignored: category === "general",
        category,
        data: [],
      });
    }

    // Create recommendation notification when results are available
    if (recommendations.length > 0) {
      try {
        await createNotification({
          userId: req.user.userId,
          title: "New Recommendations Available",
          message: `We found ${recommendations.length} ${category} recommendations for your search: "${query.trim()}".`,
          type: "recommendation",
        });
      } catch (notificationError) {
        console.error(
          "Recommendation notification error:",
          notificationError.message
        );
      }
    }

    return res.status(200).json({
      success: true,
      category,
      message: "Recommendations retrieved successfully",
      count: recommendations.length,
      data: recommendations,
    });
  } catch (error) {
    console.error("Extension recommendation error:", error);

    return res.status(502).json({
      success: false,
      message: "Unable to fetch recommendations",
    });
  }
};

module.exports = {
  handleExtensionSearch,
  getBrowserSearchHistory,
  deleteBrowserSearch,
  clearBrowserSearchHistory,
  getExtensionRecommendations,
};