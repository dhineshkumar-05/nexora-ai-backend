
const axios = require("axios");

const searchCourses = async (query) => {
  try {
    const response = await axios.get(
      "https://api.api.sh/coursera/v1/search",
      {
        params: {
          q: query,
        },
        headers: {
          "x-api-key": process.env.COURSE_API_KEY,
        },
        timeout: 30000,
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "COURSE API ERROR:",
      error.response?.data || error.message
    );

    throw new Error("Unable to fetch courses from Coursera");
  }
};

module.exports = { searchCourses };
