const { searchCourses } = require("../services/courseService");

const searchCoursesController = async (req, res) => {
  try {
    const { query } = req.body;

    if (typeof query !== "string" || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a course search keyword",
      });
    }
    const response = await searchCourses(query.trim());
    console.log("COURSE API RESPONSE:", JSON.stringify(response, null, 2));

    const courses = response?.results || response?.data?.results || [];
    console.log("Courses found:", courses.length);

    return res.status(200).json({
      success: true,
      message: "Courses retrieved successfully",
      data: courses.map((course) => ({
        id: course.id,
        title: course.name,
        provider: course.partners?.join(", ") || "Not specified",
        rating: course.rating ?? null,
        ratingCount: course.rating_count || 0,
        level: course.level || "Not specified",
        duration: course.duration || "Not specified",
        image: course.image || null,
        courseLink: course.url,
        free: course.free,
        description: course.tagline || "",
        skills: course.skills || [],
      })),
    });
  } catch (error) {
    console.error("Course controller error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to retrieve courses right now",
    });
  }
};

module.exports = { searchCoursesController };
