import pg from 'pg';
import {config} from '../src/config.ts';
import {defaultProducts} from '../defaultData/defaultProducts.js';
import {defaultDeliveryOptions} from '../defaultData/defaultDeliveryOptions.js';

const client = new pg.Client({
  connectionString: config.DATABASE_URL});
  await client.connect();

try{
   for (const option of defaultDeliveryOptions){
      await client.query(
        `INSERT INTO delivery_options (id,delivery_days,price_cents)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO NOTHING`,
         [option.id, option.deliveryDays, option.priceCents],
      );
   }

   for (const product of defaultProducts) {
    await client.query(
      `INSERT INTO products (id,image,name, rating_stars, rating_count, price_cents, keywords)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
         [product.id, product.image,product.name, product.rating.stars, product.rating.count,product.priceCents, product.keywords],
    );
   }
} finally {
  await client.end();
}