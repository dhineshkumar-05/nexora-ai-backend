// Needs Node 18+ (built-in fetch). No API keys required for these three sources.

const REQUEST_TIMEOUT_MS = 10000;

const getJson = async (url) => {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
};

/*
  Every category returns the same item shape, so one frontend page
  can render all of them:

  {
    id, category, title, subtitle, detail,
    tags: [], rating, image, url, source
  }
*/

/* ---------- Books (Open Library) ---------- */
const searchBooks = async (query) => {
  const url =
    "https://openlibrary.org/search.json" +
    `?q=${encodeURIComponent(query)}&limit=20` +
    "&fields=key,title,author_name,first_publish_year,cover_i,ratings_average,subject";

  const data = await getJson(url);

  return (data.docs || []).map((book) => ({
    id: book.key,
    category: "books",
    title: book.title,
    subtitle: (book.author_name || []).slice(0, 2).join(", ") || "Unknown author",
    detail: book.first_publish_year
      ? `First published ${book.first_publish_year}`
      : "",
    tags: (book.subject || []).slice(0, 3),
    rating: book.ratings_average ? book.ratings_average.toFixed(1) : null,
    image: book.cover_i
      ? `https://covers.openlibrary.org/b/id/${book.cover_i}-L.jpg`
      : null,
    url: `https://openlibrary.org${book.key}`,
    source: "Open Library",
  }));
};

/* ---------- Recipes (TheMealDB) ---------- */
const mapMeal = (meal) => ({
  id: meal.idMeal,
  category: "recipes",
  title: meal.strMeal,
  subtitle: [meal.strArea, meal.strCategory].filter(Boolean).join(" · "),
  detail: "",
  tags: meal.strTags ? meal.strTags.split(",").slice(0, 3) : [],
  rating: null,
  image: meal.strMealThumb || null,
  url: `https://www.themealdb.com/meal/${meal.idMeal}`,
  source: "TheMealDB",
});

const searchRecipes = async (query) => {
  // 1. Search by meal name
  const byName = await getJson(
    `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`
  );

  if (byName.meals && byName.meals.length) {
    return byName.meals.slice(0, 20).map(mapMeal);
  }

  // 2. Try the whole query as an ingredient (e.g. "chicken")
  const byIngredient = await getJson(
    `https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(
      query.trim().replace(/\s+/g, "_")
    )}`
  );

  if (byIngredient.meals && byIngredient.meals.length) {
    return byIngredient.meals.slice(0, 20).map(mapMeal);
  }

  // 3. Try each word on its own, longest first (e.g. "chicken biryani" -> "biryani")
  const words = query
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .sort((a, b) => b.length - a.length);

  for (const word of words) {
    const byWord = await getJson(
      `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(word)}`
    );

    if (byWord.meals && byWord.meals.length) {
      return byWord.meals.slice(0, 20).map(mapMeal);
    }
  }

  return [];
};

/* ---------- Music (iTunes Search) ---------- */
const searchMusic = async (query) => {
  const url =
    "https://itunes.apple.com/search" +
    `?term=${encodeURIComponent(query)}&media=music&entity=song&limit=20&country=IN`;

  const data = await getJson(url);

  return (data.results || []).map((track) => ({
    id: String(track.trackId),
    category: "music",
    title: track.trackName,
    subtitle: track.artistName,
    detail: track.collectionName || "",
    tags: [
      track.primaryGenreName,
      track.releaseDate ? track.releaseDate.slice(0, 4) : null,
    ].filter(Boolean),
    rating: null,
    image: track.artworkUrl100
      ? track.artworkUrl100.replace("100x100", "400x400")
      : null,
    url: track.trackViewUrl,
    source: "Apple Music",
  }));
};

const CATEGORY_SEARCHERS = {
  books: searchBooks,
  recipes: searchRecipes,
  music: searchMusic,
};

const isSupportedCategory = (category) =>
  Object.prototype.hasOwnProperty.call(CATEGORY_SEARCHERS, category);

const searchByCategory = async (category, query) => {
  if (!isSupportedCategory(category)) {
    throw new Error(`Unsupported category: ${category}`);
  }

  const items = await CATEGORY_SEARCHERS[category](query);

  // Drop anything unusable
  return items.filter((item) => item.title && item.url);
};

module.exports = {
  searchByCategory,
  isSupportedCategory,
  CATEGORY_SEARCHERS,
};