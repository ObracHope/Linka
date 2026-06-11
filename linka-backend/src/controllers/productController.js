const db = require('../config/database');
const { slugify, paginate, apiResponse } = require('../utils/helpers');

exports.listProducts = async (req, res) => {
  const { page, limit, offset } = paginate(req.query.page, req.query.limit);
  const { category_id, q, min_price, max_price, condition, sort = 'newest' } = req.query;

  const conditions = ["p.status = 'active'"];
  const params = [];
  let paramIndex = 1;

  if (category_id) {
    conditions.push(`p.category_id = $${paramIndex++}`);
    params.push(category_id);
  }
  if (q) {
    conditions.push(`(p.title ILIKE $${paramIndex} OR p.description ILIKE $${paramIndex})`);
    params.push(`%${q}%`);
    paramIndex++;
  }
  if (min_price) {
    conditions.push(`p.price >= $${paramIndex++}`);
    params.push(min_price);
  }
  if (max_price) {
    conditions.push(`p.price <= $${paramIndex++}`);
    params.push(max_price);
  }
  if (condition) {
    conditions.push(`p.condition = $${paramIndex++}`);
    params.push(condition);
  }

  const orderMap = {
    newest: 'p.created_at DESC',
    price_asc: 'p.price ASC',
    price_desc: 'p.price DESC',
    popular: 'p.views DESC',
  };
  const orderBy = orderMap[sort] || orderMap.newest;

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await db.query(`SELECT COUNT(*) FROM products p ${where}`, params);
  const total = parseInt(countResult.rows[0].count, 10);

  params.push(limit, offset);
  const result = await db.query(
    `SELECT p.*, u.full_name AS seller_name, u.rating AS seller_rating,
            (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id AND pi.is_primary = TRUE LIMIT 1) AS image
     FROM products p
     JOIN users u ON u.id = p.seller_id
     ${where}
     ORDER BY ${orderBy}
     LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
    params
  );

  return apiResponse(res, {
    data: { products: result.rows },
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.getProduct = async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT p.*, u.full_name AS seller_name, u.rating AS seller_rating, u.is_verified AS seller_verified,
            c.name AS category_name
     FROM products p
     JOIN users u ON u.id = p.seller_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = $1`,
    [id]
  );

  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Product not found' });
  }

  const images = await db.query(
    'SELECT image_url, is_primary FROM product_images WHERE product_id = $1 ORDER BY sort_order',
    [id]
  );

  await db.query('UPDATE products SET views = views + 1 WHERE id = $1', [id]);

  return apiResponse(res, {
    data: { ...result.rows[0], images: images.rows },
  });
};

exports.createProduct = async (req, res) => {
  const { title, description, price, category_id, condition = 'new', location, images = [] } = req.body;
  const slug = `${slugify(title)}-${Date.now()}`;

  const result = await db.query(
    `INSERT INTO products (seller_id, category_id, title, slug, description, price, condition, location)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [req.userId, category_id, title, slug, description, price, condition, location]
  );

  const product = result.rows[0];

  for (let i = 0; i < images.length; i++) {
    await db.query(
      `INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
       VALUES ($1, $2, $3, $4)`,
      [product.id, images[i], i === 0, i]
    );
  }

  return apiResponse(res, { status: 201, data: product, message: 'Product created' });
};

exports.updateProduct = async (req, res) => {
  const { id } = req.params;
  const { title, description, price, condition, location, status } = req.body;

  const result = await db.query(
    `UPDATE products SET
       title = COALESCE($1, title),
       description = COALESCE($2, description),
       price = COALESCE($3, price),
       condition = COALESCE($4, condition),
       location = COALESCE($5, location),
       status = COALESCE($6, status),
       updated_at = NOW()
     WHERE id = $7 AND seller_id = $8 RETURNING *`,
    [title, description, price, condition, location, status, id, req.userId]
  );

  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Product not found or unauthorized' });
  }

  return apiResponse(res, { data: result.rows[0], message: 'Product updated' });
};

exports.deleteProduct = async (req, res) => {
  const { id } = req.params;
  const result = await db.query('DELETE FROM products WHERE id = $1 AND seller_id = $2 RETURNING id', [
    id,
    req.userId,
  ]);

  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Product not found or unauthorized' });
  }

  return apiResponse(res, { message: 'Product deleted' });
};
