const dotenv = require("dotenv");
dotenv.config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const searchRoutes = require("./routes/searchRoutes");
const jobsRoutes = require("./routes/jobsRoutes");
const courseRoutes = require("./routes/courseRoutes");
const extensionRoutes = require("./routes/extensionRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const productRoutes = require("./routes/productRoutes");
const discoverRoutes = require("./routes/discoverRoutes"); // NEW: books, recipes, music
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const Port = process.env.PORT || 5000;

app.use(express.json());
app.use(cors());

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to Nexora-Ai Backend",
    status: "server is running",
  });
});

app.use("/api/search", searchRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobsRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/extension", extensionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/products", productRoutes);
app.use("/api/discover", discoverRoutes); // NEW
app.use("/api/admin", adminRoutes);

const startServer = async () => {
  await connectDB();

  app.listen(Port, () => {
    console.log(`Nexora-Ai server running on port ${Port}`);
  });
};

startServer();