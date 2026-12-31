const { searchJobs } = require("../services/adzunaService");
const { parseLevel, filterByLevel } = require("../utils/jobFilters");

const searchJobsController = async (req, res) => {
  try {
    const { query, location } = req.body;

    if (typeof query !== "string" || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a job search keyword",
      });
    }

    const { cleaned, maxYears } = parseLevel(query.trim());

    const results = await searchJobs(
      cleaned,
      typeof location === "string" && location.trim()
        ? location.trim()
        : "India"
    );

    const jobs = filterByLevel(results, maxYears);

    return res.status(200).json({
      success: true,
      message: "Jobs retrieved successfully",
      data: jobs,
    });
  } catch (error) {
    console.error("Jobs controller error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to retrieve jobs right now",
    });
  }
};

module.exports = { searchJobsController };