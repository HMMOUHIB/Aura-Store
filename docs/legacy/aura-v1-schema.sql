-- Create database
CREATE DATABASE IF NOT EXISTS aura_store;

USE aura_store;


-- USERS TABLE


CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('user','admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================
-- CATEGORIES TABLE
-- =========================

CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL
);

-- =========================
-- PRODUCTS TABLE
-- =========================

CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    image VARCHAR(255),
    category_id INT,
    stock INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (category_id)
    REFERENCES categories(id)
    ON DELETE SET NULL
);

-- =========================
-- ORDERS TABLE
-- =========================

CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    total_price DECIMAL(10,2),
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE
);


-- ORDER ITEMS TABLE


CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT,
    product_id INT,
    quantity INT DEFAULT 1,
    price DECIMAL(10,2),

    FOREIGN KEY (order_id)
    REFERENCES orders(id)
    ON DELETE CASCADE,

    FOREIGN KEY (product_id)
    REFERENCES products(id)
    ON DELETE CASCADE
);

-- =========================
-- SAMPLE DATA
-- =========================

-- Admin account
INSERT INTO users (name, email, password, role)
VALUES (
    'Admin',
    'admin@aura.com',
    '123456',
    'admin'
);

-- Categories
INSERT INTO categories (name) VALUES
('Men'),
('Women'),
('Accessories');

-- Products
INSERT INTO products
(name, description, price, image, category_id, stock)
VALUES
(
'T-Shirt Black',
'Premium black cotton T-shirt',
59.99,
'tshirt-black.jpg',
1,
20
),
(
'Women Jacket',
'Luxury winter jacket',
129.99,
'jacket.jpg',
2,
10
),
(
'Leather Belt',
'High quality leather belt',
39.99,
'belt.jpg',
3,
15
);