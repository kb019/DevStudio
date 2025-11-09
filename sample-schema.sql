-- ========================================
-- Sample Database Schema for E-commerce Application
-- This schema demonstrates all SQL query types
-- Upload this file using "Upload Schema" button
-- ========================================

-- ========================================
-- TABLE DEFINITIONS
-- ========================================

-- Users table - Customer information
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  username VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  phone VARCHAR(20),
  date_of_birth DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  loyalty_points INTEGER DEFAULT 0
);

-- Products table
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  category VARCHAR(100),
  sku VARCHAR(100) UNIQUE,
  image_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_available BOOLEAN DEFAULT true
);

-- Orders table
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  shipping_address TEXT,
  billing_address TEXT,
  payment_method VARCHAR(50),
  payment_status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Order Items table
CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
);

-- Reviews table
CREATE TABLE reviews (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200),
  comment TEXT,
  is_verified_purchase BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Shopping Cart table
CREATE TABLE shopping_carts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  UNIQUE(user_id, product_id)
);

-- Addresses table
CREATE TABLE addresses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  address_type VARCHAR(50) DEFAULT 'shipping',
  street_address VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100),
  postal_code VARCHAR(20) NOT NULL,
  country VARCHAR(100) NOT NULL,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Categories table
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  parent_id INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- Create indexes for better query performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);
CREATE INDEX idx_reviews_user_id ON reviews(user_id);
CREATE INDEX idx_reviews_product_id ON reviews(product_id);
CREATE INDEX idx_shopping_carts_user_id ON shopping_carts(user_id);
CREATE INDEX idx_addresses_user_id ON addresses(user_id);

-- Sample views for common queries
CREATE VIEW user_order_summary AS
SELECT 
  u.id as user_id,
  u.email,
  u.username,
  COUNT(DISTINCT o.id) as total_orders,
  SUM(o.total_amount) as total_spent,
  MAX(o.created_at) as last_order_date
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
GROUP BY u.id, u.email, u.username;

CREATE VIEW product_sales_summary AS
SELECT 
  p.id as product_id,
  p.name,
  p.price,
  COUNT(oi.id) as times_ordered,
  SUM(oi.quantity) as total_quantity_sold,
  SUM(oi.total_price) as total_revenue,
  AVG(r.rating) as average_rating,
  COUNT(DISTINCT r.id) as review_count
FROM products p
LEFT JOIN order_items oi ON p.id = oi.product_id
LEFT JOIN reviews r ON p.id = r.product_id
GROUP BY p.id, p.name, p.price;

-- ========================================
-- EXAMPLE QUERIES FOR EACH SQL OPERATION
-- ========================================

-- ========================================
-- 1. SELECT QUERIES
-- ========================================

-- Basic SELECT - Get all users
-- SELECT * FROM users;

-- SELECT with specific columns
-- SELECT id, email, username, first_name, last_name FROM users;

-- SELECT with WHERE clause
-- SELECT * FROM users WHERE is_active = true;

-- SELECT with multiple conditions
-- SELECT * FROM products WHERE price > 100 AND is_available = true;

-- SELECT with ORDER BY
-- SELECT * FROM products ORDER BY price DESC;

-- SELECT with LIMIT
-- SELECT * FROM products ORDER BY created_at DESC LIMIT 10;

-- SELECT with aggregation
-- SELECT category, COUNT(*) as product_count, AVG(price) as avg_price 
-- FROM products 
-- GROUP BY category;

-- SELECT with HAVING
-- SELECT user_id, COUNT(*) as order_count, SUM(total_amount) as total_spent
-- FROM orders
-- GROUP BY user_id
-- HAVING COUNT(*) > 5;

-- ========================================
-- 2. JOIN QUERIES
-- ========================================

-- INNER JOIN - Users with their orders
-- SELECT u.username, u.email, o.id as order_id, o.total_amount, o.status
-- FROM users u
-- INNER JOIN orders o ON u.id = o.user_id;

-- LEFT JOIN - All users and their orders (including users with no orders)
-- SELECT u.username, COUNT(o.id) as order_count, COALESCE(SUM(o.total_amount), 0) as total_spent
-- FROM users u
-- LEFT JOIN orders o ON u.id = o.user_id
-- GROUP BY u.id, u.username;

-- Multiple JOINs - Orders with user and product details
-- SELECT 
--   o.id as order_id,
--   u.username,
--   u.email,
--   p.name as product_name,
--   oi.quantity,
--   oi.unit_price,
--   oi.total_price
-- FROM orders o
-- INNER JOIN users u ON o.user_id = u.id
-- INNER JOIN order_items oi ON o.id = oi.order_id
-- INNER JOIN products p ON oi.product_id = p.id;

-- JOIN with WHERE - Recent orders from active users
-- SELECT u.username, o.id, o.total_amount, o.created_at
-- FROM users u
-- INNER JOIN orders o ON u.id = o.user_id
-- WHERE u.is_active = true 
--   AND o.created_at > CURRENT_DATE - INTERVAL '30 days'
-- ORDER BY o.created_at DESC;

-- Complex JOIN - Products with average rating and total sales
-- SELECT 
--   p.name,
--   p.price,
--   p.stock_quantity,
--   COALESCE(AVG(r.rating), 0) as avg_rating,
--   COUNT(DISTINCT r.id) as review_count,
--   COALESCE(SUM(oi.quantity), 0) as total_sold
-- FROM products p
-- LEFT JOIN reviews r ON p.id = r.product_id
-- LEFT JOIN order_items oi ON p.id = oi.product_id
-- GROUP BY p.id, p.name, p.price, p.stock_quantity
-- ORDER BY total_sold DESC;

-- ========================================
-- 3. INSERT QUERIES
-- ========================================

-- INSERT single row
-- INSERT INTO users (email, username, password_hash, first_name, last_name, phone)
-- VALUES ('john.doe@example.com', 'johndoe', 'hashed_password', 'John', 'Doe', '555-0123');

-- INSERT multiple rows
-- INSERT INTO products (name, description, price, stock_quantity, category, sku)
-- VALUES 
--   ('Laptop Pro', 'High-performance laptop', 1299.99, 50, 'Electronics', 'LAP-001'),
--   ('Wireless Mouse', 'Ergonomic wireless mouse', 29.99, 200, 'Electronics', 'MOU-001'),
--   ('USB-C Cable', 'Fast charging cable', 19.99, 500, 'Accessories', 'CAB-001');

-- INSERT with SELECT (copy data from another table)
-- INSERT INTO shopping_carts (user_id, product_id, quantity)
-- SELECT user_id, product_id, 1
-- FROM reviews
-- WHERE rating >= 4
-- ON CONFLICT (user_id, product_id) DO NOTHING;

-- ========================================
-- 4. UPDATE QUERIES
-- ========================================

-- UPDATE single row
-- UPDATE users 
-- SET is_active = false 
-- WHERE id = 1;

-- UPDATE with multiple columns
-- UPDATE products
-- SET price = 999.99, 
--     stock_quantity = 100,
--     updated_at = CURRENT_TIMESTAMP
-- WHERE id = 1;

-- UPDATE with calculation
-- UPDATE products
-- SET price = price * 0.9
-- WHERE category = 'Electronics' AND stock_quantity > 100;

-- UPDATE based on JOIN
-- UPDATE users u
-- SET loyalty_points = loyalty_points + 100
-- FROM orders o
-- WHERE u.id = o.user_id 
--   AND o.status = 'completed'
--   AND o.created_at > CURRENT_DATE - INTERVAL '7 days';

-- UPDATE with subquery
-- UPDATE products
-- SET is_available = false
-- WHERE id IN (
--   SELECT product_id 
--   FROM order_items 
--   GROUP BY product_id 
--   HAVING SUM(quantity) > 1000
-- );

-- ========================================
-- 5. DELETE QUERIES
-- ========================================

-- DELETE single row
-- DELETE FROM shopping_carts WHERE id = 1;

-- DELETE with WHERE condition
-- DELETE FROM reviews 
-- WHERE rating < 2 AND is_verified_purchase = false;

-- DELETE with date condition
-- DELETE FROM shopping_carts
-- WHERE updated_at < CURRENT_DATE - INTERVAL '90 days';

-- DELETE with subquery
-- DELETE FROM order_items
-- WHERE order_id IN (
--   SELECT id FROM orders 
--   WHERE status = 'cancelled' 
--     AND created_at < CURRENT_DATE - INTERVAL '1 year'
-- );

-- DELETE with JOIN (PostgreSQL syntax)
-- DELETE FROM shopping_carts sc
-- USING products p
-- WHERE sc.product_id = p.id 
--   AND p.is_available = false;

-- ========================================
-- 6. CREATE TABLE QUERIES
-- ========================================

-- CREATE simple table
-- CREATE TABLE IF NOT EXISTS wish_list (
--   id SERIAL PRIMARY KEY,
--   user_id INTEGER NOT NULL,
--   product_id INTEGER NOT NULL,
--   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--   FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
--   FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
--   UNIQUE(user_id, product_id)
-- );

-- CREATE table with constraints
-- CREATE TABLE IF NOT EXISTS coupons (
--   id SERIAL PRIMARY KEY,
--   code VARCHAR(50) NOT NULL UNIQUE,
--   discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
--   discount_value DECIMAL(10, 2) NOT NULL CHECK (discount_value > 0),
--   min_purchase_amount DECIMAL(10, 2) DEFAULT 0,
--   max_uses INTEGER DEFAULT NULL,
--   times_used INTEGER DEFAULT 0,
--   valid_from TIMESTAMP NOT NULL,
--   valid_until TIMESTAMP NOT NULL,
--   is_active BOOLEAN DEFAULT true,
--   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--   CHECK (valid_until > valid_from)
-- );

-- CREATE table with indexes
-- CREATE TABLE IF NOT EXISTS product_inventory_log (
--   id SERIAL PRIMARY KEY,
--   product_id INTEGER NOT NULL,
--   change_type VARCHAR(50) NOT NULL,
--   quantity_change INTEGER NOT NULL,
--   previous_quantity INTEGER NOT NULL,
--   new_quantity INTEGER NOT NULL,
--   reason TEXT,
--   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--   created_by INTEGER,
--   FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
--   FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
-- );
-- CREATE INDEX idx_inventory_log_product ON product_inventory_log(product_id);
-- CREATE INDEX idx_inventory_log_date ON product_inventory_log(created_at);

-- ========================================
-- 7. ADVANCED SELECT QUERIES
-- ========================================

-- Subquery in SELECT
-- SELECT 
--   u.username,
--   u.email,
--   (SELECT COUNT(*) FROM orders WHERE user_id = u.id) as order_count,
--   (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE user_id = u.id) as total_spent
-- FROM users u
-- WHERE u.is_active = true;

-- Common Table Expression (CTE)
-- WITH top_customers AS (
--   SELECT user_id, SUM(total_amount) as total_spent
--   FROM orders
--   WHERE status = 'completed'
--   GROUP BY user_id
--   ORDER BY total_spent DESC
--   LIMIT 10
-- )
-- SELECT u.username, u.email, tc.total_spent
-- FROM top_customers tc
-- JOIN users u ON tc.user_id = u.id;

-- UNION - Combine results
-- SELECT 'User' as type, username as name, email, created_at FROM users
-- UNION
-- SELECT 'Product' as type, name, sku as email, created_at FROM products;

-- Window Functions
-- SELECT 
--   p.name,
--   p.category,
--   p.price,
--   AVG(p.price) OVER (PARTITION BY p.category) as avg_category_price,
--   RANK() OVER (PARTITION BY p.category ORDER BY p.price DESC) as price_rank
-- FROM products p
-- WHERE p.is_available = true;

-- CASE statements
-- SELECT 
--   id,
--   total_amount,
--   CASE 
--     WHEN total_amount > 1000 THEN 'High Value'
--     WHEN total_amount > 500 THEN 'Medium Value'
--     ELSE 'Low Value'
--   END as order_category,
--   CASE 
--     WHEN status = 'completed' THEN 'Fulfilled'
--     WHEN status IN ('pending', 'processing') THEN 'In Progress'
--     ELSE 'Other'
--   END as order_status_group
-- FROM orders;

-- ========================================
-- AI QUERY GENERATION EXAMPLES
-- Try these prompts in the AI Query Builder:
-- ========================================

-- 1. "Show me all active users who have made more than 5 orders"
-- 2. "Get the top 10 best selling products with their total revenue"
-- 3. "Find users who have items in their shopping cart but haven't made any orders"
-- 4. "List all products that are low in stock (less than 10 items) and have high ratings"
-- 5. "Show me the average order value by month for the last 6 months"
-- 6. "Get all orders with their items and customer details for orders placed this week"
-- 7. "Find products with no reviews yet"
-- 8. "Show me users who have written reviews but never purchased the products"
-- 9. "Get the total sales and number of orders for each product category"
-- 10. "Find all completed orders where the total doesn't match the sum of order items"

-- ========================================
-- END OF SCHEMA
-- ========================================
