
const cheerio = require("cheerio");

// Extract job information from authorized HTML content
const parseJobListings = (html, selectors, baseUrl) => {
  if (typeof html !== "string" || !html.trim()) {
    throw new Error("Valid HTML content is required");
  }

  if (!selectors || !selectors.container || !selectors.title) {
    throw new Error("Job container and title selectors are required");
  }

  const $ = cheerio.load(html);
  const jobs = [];

  $(selectors.container).each((index, element) => {
    const card = $(element);

    const getText = (selector) => {
      if (!selector) return "";

      return card
        .find(selector)
        .first()
        .text()
        .replace(/\s+/g, " ")
        .trim();
    };

    const title = getText(selectors.title);

    if (!title) return;

    const link = selectors.link
      ? card.find(selectors.link).first().attr("href")
      : null;

    let applyLink = null;

    if (link && baseUrl) {
      try {
        applyLink = new URL(link, baseUrl).toString();
      } catch {
        applyLink = null;
      }
    }

    jobs.push({
      title,
      company: getText(selectors.company) || "Not specified",
      location: getText(selectors.location) || "Not specified",
      description: getText(selectors.description),
      salary: getText(selectors.salary),
      postedDate: getText(selectors.postedDate),
      applyLink,
    });
  });

  return jobs;
};

module.exports = {
  parseJobListings,
};
