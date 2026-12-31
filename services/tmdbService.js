const https = require("https");
const axios = require("axios");

const TMDB = "https://api.themoviedb.org/3";

// Reuse connections, and use IPv4 only
const agent = new https.Agent({ keepAlive: true, family: 4 });

// Simple in-memory cache
const cache = new Map();
const CACHE_TIME = 10 * 60 * 1000; // 10 minutes
const MAX_CACHE = 500;

// Language words people type -> TMDB original language code
const LANGUAGES = {
  tamil: "ta",
  telugu: "te",
  malayalam: "ml",
  kannada: "kn",
  hindi: "hi",
  bengali: "bn",
  marathi: "mr",
  punjabi: "pa",
  english: "en",
  korean: "ko",
  japanese: "ja",
  chinese: "zh",
  spanish: "es",
  french: "fr",
};

// Genre words -> TMDB genre id
const GENRES = {
  action: 28,
  comedy: 35,
  romance: 10749,
  romantic: 10749,
  thriller: 53,
  horror: 27,
  drama: 18,
  crime: 80,
  fantasy: 14,
  animation: 16,
  family: 10751,
  adventure: 12,
  mystery: 9648,
  war: 10752,
  history: 36,
  documentary: 99,
};

// Words that only tell us "this is a movie search"
const FILLER = new Set([
  "movie", "movies", "film", "films", "cinema", "watch", "trailer",
  "web", "series", "best", "top", "new", "latest", "good", "popular", "old",
  "of", "the", "in", "a", "an", "for",
]);

// "best tamil comedy movies" -> { language: "ta", genre: 35, cleaned: "" }
const parseQuery = (query) => {
  let language = "";
  let genre = null;
  const rest = [];

  query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .forEach((word) => {
      if (LANGUAGES[word]) language = LANGUAGES[word];
      else if (GENRES[word]) genre = genre || GENRES[word];
      else if (!FILLER.has(word)) rest.push(word);
    });

  return { language, genre, cleaned: rest.join(" ") };
};

// One TMDB request, with one retry for temporary errors
const fetchFromTmdb = async (path, params) => {
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const start = Date.now();

    try {
      const response = await axios.get(`${TMDB}${path}`, {
        params: { include_adult: false, ...params },
        headers: {
          Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
          accept: "application/json",
        },
        timeout: 5000,
        httpsAgent: agent,
      });

      console.log(`TMDB ${path}: ${Date.now() - start}ms`);
      return response.data;
    } catch (error) {
      console.log("TMDB ERROR DETAILS:", {
        path,
        attempt,
        time: Date.now() - start,
        message: error.message,
        code: error.code,
        status: error.response?.status,
      });

      const shouldRetry =
        !error.response ||
        error.response.status >= 500 ||
        error.response.status === 429;

      if (!shouldRetry || attempt === maxAttempts) {
        throw new Error("Unable to fetch data from TMDB");
      }

      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
};

// Cached version: same request within 10 minutes is answered from memory
const tmdbGet = (path, params = {}) => {
  const key = path + JSON.stringify(params);
  const saved = cache.get(key);

  if (saved && Date.now() < saved.expires) return saved.promise;

  const promise = fetchFromTmdb(path, params).catch((error) => {
    cache.delete(key); // never cache failures
    throw error;
  });

  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
  cache.set(key, { promise, expires: Date.now() + CACHE_TIME });

  return promise;
};

const discover = async ({ language, genre, peopleIds }) => {
  const params = {
    sort_by: "popularity.desc",
    "vote_count.gte": 10,
    language: "en-US",
  };

  if (language) params.with_original_language = language;
  if (genre) params.with_genres = genre;
  if (peopleIds && peopleIds.length) params.with_people = peopleIds.join("|");

  const data = await tmdbGet("/discover/movie", params);
  return data.results || [];
};

const normalize = (text) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

// People whose name contains every word typed (actors, actresses, directors...)
const matchPeople = (people, cleaned) => {
  const words = normalize(cleaned).split(" ").filter(Boolean);
  if (words.length === 0) return [];

  return people
    .filter((person) => {
      const tokens = normalize(person.name).split(" ");
      return words.every((word) => tokens.includes(word));
    })
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    .slice(0, 2);
};

const mergeUnique = (...lists) => {
  const seen = new Set();
  const merged = [];

  lists.flat().forEach((movie) => {
    if (!movie || seen.has(movie.id)) return;
    seen.add(movie.id);
    merged.push(movie);
  });

  return merged;
};

// Search movies: understands language ("tamil"), genre ("comedy"),
// actor names ("vijay") and normal titles ("leo")
const searchMovies = async (query) => {
  const { language, genre, cleaned } = parseQuery(query);

  let results = [];

  if (cleaned) {
    const [byTitle, people] = await Promise.all([
      tmdbGet("/search/movie", { query: cleaned }),
      tmdbGet("/search/person", { query: cleaned }).catch(() => ({ results: [] })),
    ]);

    results = byTitle.results || [];

    // If a language was typed, keep only that language
    if (language) {
      results = results.filter((movie) => movie.original_language === language);
    }

    // Name of an actor, actress, director...? Add their movies
    const matched = matchPeople(people.results || [], cleaned);

    if (matched.length > 0) {
      const personMovies = await discover({
        language,
        genre,
        peopleIds: matched.map((person) => person.id),
      });

      // Full name typed (for example "vijay sethupathi"): their movies first
      const exactName = matched.some(
        (person) => normalize(person.name) === normalize(cleaned),
      );

      results = exactName
        ? mergeUnique(personMovies, results)
        : mergeUnique(results, personMovies);
    }
  }

  // Language and/or genre only, or not enough results yet
  if ((language || genre) && results.length < 10) {
    const byFilter = await discover({ language, genre });
    results = mergeUnique(results, byFilter);
  }

  // Nothing special found: normal TMDB search with the original text
  if (results.length === 0) {
    const data = await tmdbGet("/search/movie", { query });
    results = data.results || [];
  }

  console.log("TMDB movies found:", results.length, { language, genre, cleaned });

  return results.slice(0, 20);
};

// Get movie recommendations
const getMovieRecommendations = async (movieId) => {
  const data = await tmdbGet(`/movie/${movieId}/recommendations`);
  return data.results || [];
};

module.exports = {
  searchMovies,
  getMovieRecommendations,
};