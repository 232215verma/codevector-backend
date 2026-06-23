const express = require('express');
const pool = require('./db');
require('dotenv').config();

const app = express();
app.use(express.json());

// GET /products?category=electronics&cursor=xxx&limit=20
app.get('/products', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const category = req.query.category;
    const cursor = req.query.cursor;

    let query, params;

    if (cursor) {
      // Decode cursor
      const { created_at, id } = JSON.parse(Buffer.from(cursor, 'base64').toString());

      if (category) {
        query = `
          SELECT id, name, category, price, created_at, updated_at
          FROM products
          WHERE category = $1
          AND (created_at, id) < ($2, $3)
          ORDER BY created_at DESC, id DESC
          LIMIT $4
        `;
        params = [category, created_at, id, limit];
      } else {
        query = `
          SELECT id, name, category, price, created_at, updated_at
          FROM products
          WHERE (created_at, id) < ($1, $2)
          ORDER BY created_at DESC, id DESC
          LIMIT $3
        `;
        params = [created_at, id, limit];
      }
    } else {
      if (category) {
        query = `
          SELECT id, name, category, price, created_at, updated_at
          FROM products
          WHERE category = $1
          ORDER BY created_at DESC, id DESC
          LIMIT $2
        `;
        params = [category, limit];
      } else {
        query = `
          SELECT id, name, category, price, created_at, updated_at
          FROM products
          ORDER BY created_at DESC, id DESC
          LIMIT $1
        `;
        params = [limit];
      }
    }

    const result = await pool.query(query, params);
    const products = result.rows;

    // Create next cursor from last item
    let nextCursor = null;
    if (products.length === limit) {
      const last = products[products.length - 1];
      nextCursor = Buffer.from(JSON.stringify({
        created_at: last.created_at,
        id: last.id
      })).toString('base64');
    }

    res.json({
      data: products,
      nextCursor,
      count: products.length
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// GET /products/:id
app.get('/products/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM products WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});