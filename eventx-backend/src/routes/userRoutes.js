const express = require("express");
const { authMiddleware } = require("../middleware/authMiddleware");
const {
  getUsers,
  getUserById,
  updateProfile,
  deleteUser,
} = require("../controllers/userController");

const router = express.Router();

// Admin only
router.get("/", authMiddleware, getUsers);
router.delete("/:id", authMiddleware, deleteUser);

// Any logged-in user
router.get("/:id", authMiddleware, getUserById);
router.put("/me", authMiddleware, updateProfile);

module.exports = router;
