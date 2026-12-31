const processSearchQuery = (query, category) => {
  return {
    query: query.trim(),
    category: category.toLowerCase(),
    status: "received",
  };
};

module.exports = { processSearchQuery };
