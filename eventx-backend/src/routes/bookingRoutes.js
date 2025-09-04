const express = require("express");
const router = express.Router();
const bookingController = require("../controllers/bookingController");
const { authMiddleware } = require("../middleware/authMiddleware");

// Create a booking
router.post("/", authMiddleware, bookingController.createBooking);

// Get current user's bookings
router.get("/my", authMiddleware, bookingController.getMyBookings);

// Cancel a booking
router.delete("/:id", authMiddleware, bookingController.cancelBooking);

module.exports = router;
