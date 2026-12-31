const express = require("express");

const { searchJobsController } = require("../controllers/jobsController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/search", authMiddleware, searchJobsController);

module.exports = router;