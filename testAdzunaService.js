
require("dotenv").config();

const { searchJobs } = require("./services/adzunaService");

const testAdzuna = async () => {
  try {
    const jobs = await searchJobs("MERN Stack Developer", "Chennai");

    console.log("Total jobs found:", jobs.length);
    console.log(JSON.stringify(jobs.slice(0, 3), null, 2));
  } catch (error) {
    console.error("Test failed:", error.message);
  }
};

testAdzuna();
