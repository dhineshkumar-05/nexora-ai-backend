
const dotenv = require("dotenv");
dotenv.config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");

const connectDB = require("../config/db");
const User = require("../models/User");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (question) =>
  new Promise((resolve) => {
    rl.question(question, resolve);
  });

const createAdmin = async () => {
  try {
    console.log("\n===== NEXORA AI ADMIN SETUP =====\n");

    const username = (await ask("Enter admin username: ")).trim();
    const email = (await ask("Enter admin email: "))
      .trim()
      .toLowerCase();
    const password = await ask("Enter admin password: ");

    if (!username || !email || password.length < 8) {
      throw new Error(
        "Username and email are required. Password must contain at least 8 characters."
      );
    }

    await connectDB();

    const existingAdmin = await User.findOne({
      role: "admin",
    });

    if (existingAdmin) {
      throw new Error(
        `An admin account already exists: ${existingAdmin.email}`
      );
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new Error(
        "This email already belongs to an account. Use a different email."
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await User.create({
      username,
      email,
      password: hashedPassword,
      role: "admin",
    });

    console.log("\nAdmin account created successfully!");
    console.log("Username:", admin.username);
    console.log("Email:", admin.email);
    console.log("Role:", admin.role);
  } catch (error) {
    console.error("\nAdmin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await mongoose.disconnect().catch(() => {});
  }
};

createAdmin();
