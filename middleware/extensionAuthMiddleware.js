
const jwt = require("jsonwebtoken");

const extensionAuthMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Extension token is required",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRETKEY);

    if (
      decoded.purpose !== "nexora-extension" ||
      !decoded.userId
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid extension token",
      });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Extension token is invalid or expired",
    });
  }
};

module.exports = extensionAuthMiddleware;
