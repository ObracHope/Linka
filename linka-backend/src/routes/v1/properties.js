const express = require('express');
const { z } = require('zod');
const { auth, requireRole } = require('../../middleware/auth');
const validate = require('../../middleware/validation');
const propertyController = require('../../controllers/propertyController');

const router = express.Router();

const propertySchema = z.object({
  property_type: z.enum(['house', 'apartment', 'villa', 'studio']),
  title: z.string().min(3),
  description: z.string().optional(),
  address: z.string().min(5),
  latitude: z.number(),
  longitude: z.number(),
  city: z.string().optional(),
  area: z.string().optional(),
  bedrooms: z.number().int().min(0).max(10).optional(),
  bathrooms: z.number().int().min(1).max(10).optional(),
  size_sqm: z.number().optional(),
  price_per_month: z.number().min(50000).max(5000000),
  deposit_months: z.number().int().min(1).max(3).optional(),
  minimum_stay_months: z.number().int().min(1).optional(),
  is_furnished: z.boolean().optional(),
  has_parking: z.boolean().optional(),
  has_security: z.boolean().optional(),
  has_water_tank: z.boolean().optional(),
  has_solar: z.boolean().optional(),
  images: z.array(z.string()).optional(),
  region_id: z.string().uuid().optional(),
  district_id: z.string().uuid().optional(),
  ward_id: z.string().uuid().optional(),
  street_id: z.string().uuid().optional(),
  house_number: z.string().optional(),
  nearest_landmark: z.string().optional(),
});

const bookSchema = z.object({
  check_in: z.string(),
  minimum_stay: z.number().int().min(1).optional(),
  tenant_name: z.string().optional(),
  tenant_phone: z.string().optional(),
});

router.get('/search/advanced', propertyController.searchPropertiesAdvanced);
router.get('/search', propertyController.searchProperties);
router.get('/', propertyController.listProperties);
router.get('/:id', propertyController.getProperty);
router.post('/', auth, requireRole('landlord', 'seller', 'admin'), validate(propertySchema), propertyController.createProperty);
router.put('/:id', auth, requireRole('landlord', 'seller', 'admin'), propertyController.updateProperty);
router.delete('/:id', auth, requireRole('landlord', 'seller', 'admin'), propertyController.deleteProperty);
router.post('/:id/book', auth, validate(bookSchema), propertyController.bookProperty);

module.exports = router;
