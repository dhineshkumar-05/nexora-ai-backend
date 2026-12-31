const express = require("express");

const {
  searchProductsController,
} = require("../controllers/productController");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/search", authMiddleware, searchProductsController);

module.exports = router;