const INTERN = /\b(intern|interns|internships?)\b/i;
const FRESHER =
  /\b(freshers?|entry[\s-]?level|graduates?|no experience|0\s*(years?|yrs?))\b/i;
const YEARS =
  /\b(\d{1,2})\s*\+?\s*(?:years?|yrs?)(?:\s*(?:of\s*)?exp(?:erience)?)?\b/i;
const SENIOR = /\b(senior|sr\.?|lead|principal|manager|architect)\b/i;

// "3+ years of experience", "2-4 yrs exp", "Experience: 3 years"
const REQUIRED =
  /(?:experience\s*:?\s*(\d{1,2})(?:\s*(?:-|–|to)\s*\d{1,2})?\s*\+?\s*(?:years?|yrs?))|(?:(\d{1,2})(?:\s*(?:-|–|to)\s*\d{1,2})?\s*\+?\s*(?:years?|yrs?)[^.]{0,30}?\bexp)/i;

// Remove level words from the query and work out the experience limit
const parseLevel = (query) => {
  const intern = INTERN.test(query);
  const fresher = FRESHER.test(query);
  const years = query.match(YEARS);

  const cleaned = query
    .replace(FRESHER, " ")
    .replace(YEARS, " ")
    .replace(/\b(for|with)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  let maxYears = null;
  if (intern || fresher) maxYears = 1;
  else if (years) maxYears = Number(years[1]);

  return { cleaned: cleaned || "trainee", maxYears };
};

// Drop jobs that ask for more experience than the user has
const filterByLevel = (jobs, maxYears) => {
  if (maxYears === null) return jobs;

  return jobs.filter((job) => {
    if (maxYears <= 1 && SENIOR.test(job.title)) return false;

    const match = `${job.title} ${job.description}`.match(REQUIRED);
    return !match || Number(match[1] || match[2]) <= maxYears;
  });
};

module.exports = { parseLevel, filterByLevel };
