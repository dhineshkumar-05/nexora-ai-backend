const {
  searchMovies,
  getMovieRecommendations,
} = require("../services/tmdbService");

const searchController = async (req, res) => {
  try {
    const { query, category } = req.body;

    if (typeof query !== "string" || query.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "A valid search query is required",
      });
    }
   
    if (typeof category !== "string" || category.toLowerCase() !== "movies") {
      return res.status(400).json({
        success: false,
        message: "Currently, only movies are supported",
      });
    }

    const movies = await searchMovies(query.trim());

    return res.status(200).json({
      success: true,
      message: "Movies retrieved successfully",
      data: movies.map((movie) => ({
        id: movie.id,
        title: movie.title,
        overview: movie.overview,
        releaseDate: movie.release_date,
        rating: movie.vote_average,
        poster: movie.poster_path
          ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
          : null,
        genreIds: movie.genre_ids,
      })),
    });
  } catch (error) {
    console.error("Search error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to fetch movie results",
    });
  }
};

const getRecommendationsController = async (req, res) => {
  try {
    const movieId = Number(req.params.movieId);

    if (!Number.isInteger(movieId) || movieId <= 0) {
      return res.status(400).json({
        success: false,
        message: "A valid movie ID is required",
      });
    }

    const movies = await getMovieRecommendations(movieId);

    return res.status(200).json({
      success: true,
      message: "Movie recommendations retrieved successfully",
      data: movies.map((movie) => ({
        id: movie.id,
        title: movie.title,
        overview: movie.overview,
        releaseDate: movie.release_date,
        rating: movie.vote_average,
        poster: movie.poster_path
          ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
          : null,
        genreIds: movie.genre_ids,
      })),
    });
  } catch (error) {
    console.error("Recommendation error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to fetch movie recommendations",
    });
  }
};

module.exports = {
  searchController,
  getRecommendationsController,
};
