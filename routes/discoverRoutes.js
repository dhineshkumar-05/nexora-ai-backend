const express = require("express");

const {
  discoverSearchController,
} = require("../controllers/discoverController");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// POST /api/discover/books/search
// POST /api/discover/recipes/search
// POST /api/discover/music/search

router.post("/:category/search", authMiddleware, discoverSearchController);

module.exports = router;