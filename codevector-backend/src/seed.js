const pool = require('./db');

const categories = ['electronics', 'clothing', 'books', 'food', 'sports', 'furniture', 'toys', 'beauty'];

async function seed() {
  console.log('Starting seed...');
  
  const batchSize = 5000;
  const total = 200000;

  for (let i = 0; i < total; i += batchSize) {
    const values = [];
    const params = [];
    let paramCount = 1;

    for (let j = 0; j < batchSize; j++) {
      const idx = i + j;
      const name = `Product ${idx}`;
      const category = categories[idx % categories.length];
      const price = (Math.random() * 1000).toFixed(2);

      values.push(`(gen_random_uuid(), $${paramCount}, $${paramCount+1}, $${paramCount+2}, NOW(), NOW())`);
      params.push(name, category, price);
      paramCount += 3;
    }

    await pool.query(
      `INSERT INTO products (id, name, category, price, created_at, updated_at) VALUES ${values.join(',')}`,
      params
    );

    console.log(`Inserted ${i + batchSize} / ${total}`);
  }

  console.log('Done! 200,000 products inserted.');
  process.exit(0);
}

seed().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});