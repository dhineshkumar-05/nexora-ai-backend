
const express = require("express");

const {
  searchCoursesController,
} = require("../controllers/courseController");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/search", authMiddleware, searchCoursesController);

module.exports = router;
