const express = require("express");

const {
  searchController,
  getRecommendationsController,
} = require("../controllers/searchController");

const {
  getBrowserSearchHistory,
  deleteBrowserSearch,
  clearBrowserSearchHistory,
} = require("../controllers/extensionSearchController");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", authMiddleware, searchController);

router.get(
  "/recommendations/:movieId",
  authMiddleware,
  getRecommendationsController,
);

router.get("/history", authMiddleware, getBrowserSearchHistory);

router.delete("/history/:id", authMiddleware, deleteBrowserSearch);

router.delete("/history", authMiddleware, clearBrowserSearchHistory);

module.exports = router;
