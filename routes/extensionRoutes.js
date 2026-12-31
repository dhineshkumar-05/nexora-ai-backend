
const express = require("express");

const {
  generatePairingCode,
  pairExtension,
} = require("../controllers/extensionController");

const {
  handleExtensionSearch,
  getExtensionRecommendations,
} = require("../controllers/extensionSearchController");

const authMiddleware = require("../middleware/authMiddleware");
const extensionAuthMiddleware = require("../middleware/extensionAuthMiddleware");

const router = express.Router();

// Generate pairing code using website login token
router.post("/pairing-code", authMiddleware, generatePairingCode);

// Exchange pairing code for extension token
router.post("/pair", pairExtension);

// Receive Google searches using extension token
router.post("/search", extensionAuthMiddleware, handleExtensionSearch);


router.post(
  "/recommendations",
  extensionAuthMiddleware,
  getExtensionRecommendations
);


module.exports = router;
