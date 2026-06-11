const express = require('express');
const { z } = require('zod');
const { auth } = require('../../middleware/auth');
const validate = require('../../middleware/validation');
const productController = require('../../controllers/productController');

const router = express.Router();

const productSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().optional(),
  price: z.number().positive(),
  category_id: z.number().int(),
  condition: z.enum(['new', 'like_new', 'good', 'fair', 'poor']).optional(),
  location: z.string().optional(),
  images: z.array(z.string().url()).optional(),
});

router.get('/', productController.listProducts);
router.get('/:id', productController.getProduct);
router.post('/', auth, validate(productSchema), productController.createProduct);
router.put('/:id', auth, productController.updateProduct);
router.delete('/:id', auth, productController.deleteProduct);

module.exports = router;
