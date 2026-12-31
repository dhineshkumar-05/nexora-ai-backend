const axios = require("axios");

const { normalizeJobs } = require("./jobNormalizer");

const searchJobs = async (query, location = "India") => {
  try {
    const response = await axios.get(
      "https://api.adzuna.com/v1/api/jobs/in/search/1",
      {
        params: {
          app_id: process.env.ADZUNA_APP_ID,
          app_key: process.env.ADZUNA_APP_KEY,
          what: query,
          where: location,
          results_per_page: 20,

          // Job freshness settings
          max_days_old: 30,
          sort_by: "date",

          "content-type": "application/json",
        },
      },
    );

    const jobs = normalizeJobs(
      response.data.results,
      "Adzuna",
      query,
      location,
    );

    return jobs;
  } catch (error) {
    console.error("ADZUNA API ERROR:", error.response?.data || error.message);

    throw new Error("Unable to fetch jobs from Adzuna");
  }
};

module.exports = { searchJobs };
