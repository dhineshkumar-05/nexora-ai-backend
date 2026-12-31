
const { normalizeJobs } = require("./services/jobNormalizer");

const sampleJobs = [
  {
    title: "MERN Stack Developer",
    company: {
      display_name: "Tech Solutions",
    },
    location: {
      display_name: "Chennai, India",
    },
    description: "React and Node.js developer required.",
    salary_min: 300000,
    salary_max: 600000,
    created: "2026-12-07",
    redirect_url: "https://example.com/apply",
  },
  {
    title: "React Developer",
    company: {
      display_name: "Digital Company",
    },
    location: {
      display_name: "Bangalore, India",
    },
    description: "Experience with React required.",
    salary_min: 400000,
    salary_max: 700000,
    created: "2026-12-06",
    redirect_url: "https://example.com/react-job",
  },
];

const results = normalizeJobs(sampleJobs, "Adzuna");

console.log("Total normalized jobs:", results.length);
console.log(JSON.stringify(results, null, 2));


