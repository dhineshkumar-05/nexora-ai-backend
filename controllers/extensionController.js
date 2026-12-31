
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const ExtensionPairing = require("../models/ExtensionPairing");
const { createNotification } = require("./notificationController");

const hashCode = (code) =>
  crypto.createHash("sha256").update(code).digest("hex");

// Website: generate a temporary pairing code.
const generatePairingCode = async (req, res) => {
  try {
    const code = crypto.randomBytes(4).toString("hex").toUpperCase();

    // Invalidate previous unused codes for this user.
    await ExtensionPairing.deleteMany({
      userId: req.user.userId,
      usedAt: null,
    });

    await ExtensionPairing.create({
      userId: req.user.userId,
      codeHash: hashCode(code),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    return res.status(200).json({
      success: true,
      code,
      expiresIn: 300,
      message: "Pairing code generated successfully",
    });
  } catch (error) {
    console.error("Pairing code error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not generate pairing code",
    });
  }
};

// Extension: exchange the code for an extension-only token.
const pairExtension = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code || !/^[A-F0-9]{8}$/i.test(code.trim())) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 8-character pairing code",
      });
    }

    const pairing = await ExtensionPairing.findOneAndUpdate(
      {
        codeHash: hashCode(code.trim().toUpperCase()),
        usedAt: null,
        expiresAt: { $gt: new Date() },
      },
      {
        $set: { usedAt: new Date() },
      },
      {
        returnDocument: "after",
      },
    );

    if (!pairing) {
      return res.status(401).json({
        success: false,
        message: "Pairing code is invalid, expired, or already used",
      });
    }

    const extensionToken = jwt.sign(
      {
        userId: pairing.userId.toString(),
        purpose: "nexora-extension",
      },
      process.env.JWT_SECRETKEY,
      { expiresIn: "7d" },
    );

    // Create notification after successful extension pairing.
    try {
      await createNotification({
        userId: pairing.userId,
        title: "Chrome Extension Connected",
        message: "Your Chrome Extension is now connected successfully.",
        type: "extension",
      });
    } catch (notificationError) {
      console.error(
        "Extension notification error:",
        notificationError.message,
      );
    }

    return res.status(200).json({
      success: true,
      token: extensionToken,
      message: "Nexora AI extension connected successfully",
    });
  } catch (error) {
    console.error("Extension pairing error:", error);

    return res.status(500).json({
      success: false,
      message: "Extension pairing failed",
    });
  }
};

module.exports = {
  generatePairingCode,
  pairExtension,
};
