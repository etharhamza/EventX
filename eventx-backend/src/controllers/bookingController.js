const Booking = require("../models/Booking");
const Event = require("../models/Event");
const qr = require("qrcode");
const mongoose = require("mongoose");

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private
exports.createBooking = async (req, res) => {
  const { eventId, seatsBooked } = req.body;
  const userId = req.user.id;

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    if (!eventId || !seatsBooked) {
      await session.abortTransaction();
      return res
        .status(400)
        .json({ message: "Event ID and seats are required" });
    }

    const event = await Event.findById(eventId).session(session);
    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.availableSeats < seatsBooked) {
      await session.abortTransaction();
      return res.status(400).json({ message: "Not enough seats available" });
    }

    const totalPrice = event.price * seatsBooked;

    // Generate QR code
    const qrCodeData = JSON.stringify({
      eventId,
      userId,
      seatsBooked,
      totalPrice,
      timestamp: new Date(),
    });
    const qrCode = await qr.toDataURL(qrCodeData);

    const newBooking = new Booking({
      user: userId,
      event: eventId,
      seatsBooked,
      totalPrice,
      qrCode,
    });

    event.availableSeats -= seatsBooked;

    await newBooking.save({ session });
    await event.save({ session });

    await session.commitTransaction();

    res.status(201).json({
      message: "Booking created successfully",
      booking: newBooking,
    });
  } catch (err) {
    console.error("Booking error:", err.message);
    await session.abortTransaction();
    res
      .status(500)
      .json({ message: "Server error during booking", error: err.message });
  } finally {
    session.endSession();
  }
};

// @desc    Get logged-in user's bookings
// @route   GET /api/bookings/my
// @access  Private
exports.getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.id })
      .populate("event", "title date location price")
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    console.error("Get bookings error:", err.message);
    res.status(500).json({
      message: "Server error while fetching bookings",
      error: err.message,
    });
  }
};

// @desc    Cancel a booking
// @route   DELETE /api/bookings/:id
// @access  Private
exports.cancelBooking = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const booking = await Booking.findById(req.params.id).session(session);
    if (!booking) {
      await session.abortTransaction();
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.user.toString() !== req.user.id) {
      await session.abortTransaction();
      return res
        .status(403)
        .json({ message: "Not authorized to cancel this booking" });
    }

    const event = await Event.findById(booking.event).session(session);
    if (event) {
      event.availableSeats += booking.seatsBooked;
      await event.save({ session });
    }

    await booking.deleteOne({ session });

    await session.commitTransaction();
    res.json({ message: "Booking cancelled successfully" });
  } catch (err) {
    console.error("Cancel booking error:", err.message);
    await session.abortTransaction();
    res
      .status(500)
      .json({ message: "Server error while cancelling booking", error: err.message });
  } finally {
    session.endSession();
  }
};
