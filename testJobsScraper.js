
const { parseJobListings } = require("./services/scraping/jobsScraper");

const sampleHTML = `
<html>
  <body>
    <div class="job-card">
      <h2 class="job-title">MERN Stack Developer</h2>
      <p class="company">Tech Solutions</p>
      <p class="location">Chennai, India</p>
      <p class="description">Looking for a React and Node.js developer.</p>
      <a class="apply-link" href="/jobs/mern-developer">Apply</a>
    </div>

    <div class="job-card">
      <h2 class="job-title">React Developer</h2>
      <p class="company">Digital Company</p>
      <p class="location">Bangalore, India</p>
      <p class="description">Experience with React is required.</p>
      <a class="apply-link" href="/jobs/react-developer">Apply</a>
    </div>
  </body>
</html>
`;

const selectors = {
  container: ".job-card",
  title: ".job-title",
  company: ".company",
  location: ".location",
  description: ".description",
  link: ".apply-link",
};

const results = parseJobListings(
  sampleHTML,
  selectors,
  "https://example.com"
);

console.log("Total jobs found:", results.length);
console.log(JSON.stringify(results, null, 2));
