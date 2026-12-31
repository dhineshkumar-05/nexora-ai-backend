
const dns = require("dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/user");

const updateUserRoles = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URL);

    console.log("MongoDB connected successfully");

    const result = await User.updateMany(
      { role: { $exists: false } },
      { $set: { role: "user" } }
    );

    console.log("Matched accounts:", result.matchedCount);
    console.log("Updated accounts:", result.modifiedCount);

    const users = await User.find()
      .select("username role")
      .lean();

    console.log("Updated user roles:", users);
  } catch (error) {
    console.error("Migration failed:", error);
  } finally {
    await mongoose.disconnect();
  }
};

updateUserRoles();
