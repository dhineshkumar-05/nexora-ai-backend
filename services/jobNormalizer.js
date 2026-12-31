const normalizeJob = (
  job,
  source = "Unknown",
  query = "",
  searchLocation = "",
) => {
  if (!job || typeof job !== "object") {
    return null;
  }

  // Format salary
  const formatSalary = (min, max) => {
    if (min && max) {
      return `₹${min} - ₹${max}`;
    }

    if (min) return `From ₹${min}`;
    if (max) return `Up to ₹${max}`;

    return "Not specified";
  };

  // Calculate job relevance score
  const calculateMatchScore = () => {
    const searchQuery = query.toLowerCase().trim();
    const jobTitle = (job.title || "").toLowerCase();
    const jobDescription = (job.description || "").toLowerCase();

    const locationQuery = searchLocation.toLowerCase().trim();
    const jobLocation = (
      job.location?.display_name ||
      job.location ||
      ""
    ).toLowerCase();

    let titleScore = 0;
    let keywordScore = 0;
    let locationScore = 0;

    // 1. Title match (50%)
    if (searchQuery && jobTitle.includes(searchQuery)) {
      titleScore = 50;
    } else if (searchQuery) {
      const words = searchQuery.split(/\s+/).filter(Boolean);
      const matchedWords = words.filter((word) => jobTitle.includes(word));

      titleScore =
        words.length > 0 ? (matchedWords.length / words.length) * 50 : 0;
    }

    // 2. Skills and keyword match (30%)
    if (searchQuery) {
      const words = searchQuery.split(/\s+/).filter(Boolean);

      const matchedWords = words.filter(
        (word) => jobDescription.includes(word) || jobTitle.includes(word),
      );

      keywordScore =
        words.length > 0 ? (matchedWords.length / words.length) * 30 : 0;
    }

    // 3. Location match (20%)
    if (locationQuery && jobLocation.includes(locationQuery)) {
      locationScore = 20;
    }

    return Math.round(titleScore + keywordScore + locationScore);
  };

  return {
    title: job.title || "Untitled Job",

    company: job.company?.display_name || job.company || "Not specified",

    location: job.location?.display_name || job.location || "Not specified",

    description: job.description || "",

    salary: job.salary || formatSalary(job.salary_min, job.salary_max),

    postedDate: job.postedDate || job.created || "Not specified",

    applyLink: job.applyLink || job.redirect_url || null,

    source: job.source || source,

    matchScore: calculateMatchScore(),
  };
};

// Normalize multiple jobs
const normalizeJobs = (jobs, source = "Unknown", query = "", location = "") => {
  if (!Array.isArray(jobs)) {
    return [];
  }

  return jobs
    .map((job) => normalizeJob(job, source, query, location))
    .filter(Boolean)
    .sort((a, b) => b.matchScore - a.matchScore);
};

module.exports = {
  normalizeJob,
  normalizeJobs,
};
