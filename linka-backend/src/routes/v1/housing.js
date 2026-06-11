const express = require('express');
const { z } = require('zod');
const { auth, requireRole } = require('../../middleware/auth');
const validate = require('../../middleware/validation');
const hostelController = require('../../controllers/hostelController');

const router = express.Router();

const hostelSchema = z.object({
  name: z.string().min(3),
  description: z.string().optional(),
  address: z.string().min(5),
  latitude: z.number(),
  longitude: z.number(),
  city: z.string().optional(),
  area: z.string().optional(),
  contact_phone: z.string().optional(),
  contact_email: z.string().optional(),
  amenities: z.record(z.boolean()).optional(),
  rules: z.string().optional(),
  images: z.array(z.string()).optional(),
  region_id: z.string().uuid().optional(),
  district_id: z.string().uuid().optional(),
  ward_id: z.string().uuid().optional(),
  street_id: z.string().uuid().optional(),
  house_number: z.string().optional(),
  nearest_landmark: z.string().optional(),
});

const roomSchema = z.object({
  room_number: z.string().min(1),
  room_type: z.enum(['single', 'double', 'triple', 'shared_4', 'shared_6', 'shared_8']),
  name: z.string().optional(),
  description: z.string().optional(),
  price_per_month: z.number().min(30000).max(500000),
  deposit_amount: z.number().optional(),
  capacity: z.number().int().min(1).max(8),
  size_sqm: z.number().optional(),
  floor_number: z.number().int().optional(),
  has_private_bathroom: z.boolean().optional(),
  has_balcony: z.boolean().optional(),
  amenities: z.record(z.boolean()).optional(),
  images: z.array(z.string()).optional(),
});

const bookingSchema = z.object({
  room_id: z.string().uuid(),
  check_in: z.string(),
  check_out: z.string(),
  number_of_beds: z.number().int().min(1).optional(),
  tenant_name: z.string().optional(),
  tenant_phone: z.string().optional(),
  tenant_email: z.string().optional(),
});

const availabilitySchema = z.object({
  updates: z.array(z.object({
    date: z.string(),
    available_beds: z.number().int().min(0),
    is_fully_booked: z.boolean().optional(),
  })),
});

// Hostels (search routes before :id)
router.get('/hostels/search/advanced', hostelController.searchHostelsAdvanced);
router.get('/hostels/search', hostelController.searchHostels);
router.get('/hostels', hostelController.listHostels);
router.get('/hostels/:id', hostelController.getHostel);
router.post('/hostels', auth, requireRole('landlord', 'seller', 'admin'), validate(hostelSchema), hostelController.createHostel);
router.get('/hostels/:id/rooms', hostelController.getHostelRooms);
router.post('/hostels/:id/rooms', auth, requireRole('landlord', 'seller', 'admin'), validate(roomSchema), hostelController.addRoom);

// Rooms & availability
router.get('/rooms/:id/availability', hostelController.getRoomAvailability);
router.post('/rooms/:id/availability', auth, requireRole('landlord', 'seller', 'admin'), validate(availabilitySchema), hostelController.updateRoomAvailability);

// Bookings
router.post('/hostel/bookings', auth, validate(bookingSchema), hostelController.createHostelBooking);
router.get('/hostel/my-bookings', auth, hostelController.getMyBookings);
router.get('/hostel/my-rooms', auth, requireRole('landlord', 'seller', 'admin'), hostelController.getMyRooms);
router.put('/hostel/bookings/:id/status', auth, hostelController.updateBookingStatus);
router.post('/rent-payments/:id/pay', auth, hostelController.payRent);

module.exports = router;
