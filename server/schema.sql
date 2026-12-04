-- ============================================================================
-- TradeLink B2B Raw-Material & RFQ Procurement Platform
-- Production PostgreSQL 16+ Relational Schema
-- Compatible with Admin Portal REST API, Buyer Portal & Seller Portal
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(40) PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(150) NOT NULL,
  role VARCHAR(30) NOT NULL CHECK (role IN ('buyer', 'seller', 'admin')),
  company VARCHAR(200),
  designation VARCHAR(150),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  suspended BOOLEAN NOT NULL DEFAULT FALSE,
  phone VARCHAR(40),
  location VARCHAR(150),
  gstin VARCHAR(32),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS materials (
  id VARCHAR(40) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  sku VARCHAR(80) UNIQUE NOT NULL,
  category VARCHAR(100) NOT NULL,
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  unit VARCHAR(30) NOT NULL DEFAULT 'kg',
  moq INTEGER NOT NULL DEFAULT 1 CHECK (moq >= 1),
  lead_time VARCHAR(80),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  seller_id VARCHAR(40),
  seller_name VARCHAR(200) NOT NULL,
  seller_verified BOOLEAN NOT NULL DEFAULT FALSE,
  rating NUMERIC(3, 2) DEFAULT 5.0,
  reviews_count INTEGER DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'Published',
  symbol VARCHAR(16),
  description TEXT,
  specs JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rfqs (
  id VARCHAR(40) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  material_name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit VARCHAR(30) NOT NULL DEFAULT 'kg',
  grade VARCHAR(150),
  specs TEXT,
  substitutes TEXT,
  target_price NUMERIC(12, 2),
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  delivery_location TEXT,
  deadline DATE,
  packaging VARCHAR(255),
  payment_terms VARCHAR(150),
  compliance_needed TEXT,
  status VARCHAR(50) NOT NULL DEFAULT 'Receiving responses',
  buyer_id VARCHAR(40),
  buyer_name VARCHAR(200) NOT NULL,
  buyer_contact VARCHAR(255),
  invited_sellers INTEGER DEFAULT 0,
  viewed_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quotations (
  id VARCHAR(40) PRIMARY KEY,
  rfq_id VARCHAR(40) NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
  seller_id VARCHAR(40),
  seller_name VARCHAR(200) NOT NULL,
  seller_verified BOOLEAN NOT NULL DEFAULT FALSE,
  rating NUMERIC(3, 2) DEFAULT 4.8,
  quoted_quantity INTEGER NOT NULL CHECK (quoted_quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price > 0),
  delivery_charge NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14, 2) NOT NULL CHECK (total_amount >= 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  lead_time VARCHAR(80),
  payment_terms VARCHAR(150),
  delivery_terms TEXT,
  validity DATE,
  packaging VARCHAR(255),
  specs_note TEXT,
  seller_notes TEXT,
  status VARCHAR(40) NOT NULL DEFAULT 'Submitted',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(40) PRIMARY KEY,
  order_number VARCHAR(40) UNIQUE NOT NULL,
  material_id VARCHAR(40),
  material_title VARCHAR(255) NOT NULL,
  seller_id VARCHAR(40),
  seller_name VARCHAR(200) NOT NULL,
  buyer_id VARCHAR(40),
  buyer_name VARCHAR(200) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit VARCHAR(30) NOT NULL DEFAULT 'kg',
  unit_price NUMERIC(12, 2) NOT NULL,
  gst_amount NUMERIC(12, 2) DEFAULT 0,
  freight_amount NUMERIC(12, 2) DEFAULT 0,
  total_amount NUMERIC(14, 2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  status VARCHAR(40) NOT NULL DEFAULT 'Processing',
  placed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expected_delivery DATE,
  delivery_address TEXT,
  payment_status VARCHAR(120),
  rfq_ref VARCHAR(40),
  quotation_ref VARCHAR(40),
  carrier VARCHAR(120),
  tracking_number VARCHAR(120),
  dispute_reason TEXT,
  tracking_steps JSONB DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS messages (
  id VARCHAR(40) PRIMARY KEY,
  thread_id VARCHAR(80) NOT NULL,
  thread_title VARCHAR(255) NOT NULL,
  sender_id VARCHAR(40),
  sender VARCHAR(200) NOT NULL,
  sender_role VARCHAR(30) NOT NULL,
  recipient VARCHAR(200) NOT NULL,
  rfq_ref VARCHAR(40),
  material_ref VARCHAR(40),
  text TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS moderation_queue (
  id VARCHAR(40) PRIMARY KEY,
  type VARCHAR(50) NOT NULL,
  entity VARCHAR(255) NOT NULL,
  seller VARCHAR(200) NOT NULL,
  target_id VARCHAR(40),
  reason TEXT,
  status VARCHAR(40) NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(40) PRIMARY KEY,
  actor VARCHAR(150) NOT NULL,
  action VARCHAR(120) NOT NULL,
  target VARCHAR(150),
  details TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform_settings (
  key VARCHAR(80) PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seller_feedbacks (
  id VARCHAR(40) PRIMARY KEY,
  order_id VARCHAR(40) UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_number VARCHAR(40) NOT NULL,
  material_id VARCHAR(40),
  material_title VARCHAR(255) NOT NULL,
  buyer_id VARCHAR(40),
  buyer_name VARCHAR(200) NOT NULL,
  seller_id VARCHAR(40),
  seller_name VARCHAR(200) NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200),
  comment TEXT NOT NULL,
  tags JSONB DEFAULT '[]'::jsonb,
  status VARCHAR(40) NOT NULL DEFAULT 'Pending Review',
  admin_note TEXT,
  reviewed_by VARCHAR(150),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Non-destructive column upgrades for pre-existing PostgreSQL installations
ALTER TABLE users ADD COLUMN IF NOT EXISTS gstin VARCHAR(32);
ALTER TABLE materials ADD COLUMN IF NOT EXISTS seller_id VARCHAR(40);
ALTER TABLE materials ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE rfqs ADD COLUMN IF NOT EXISTS buyer_id VARCHAR(40);
ALTER TABLE rfqs ADD COLUMN IF NOT EXISTS substitutes TEXT;
ALTER TABLE rfqs ADD COLUMN IF NOT EXISTS packaging VARCHAR(255);
ALTER TABLE rfqs ADD COLUMN IF NOT EXISTS compliance_needed TEXT;
ALTER TABLE rfqs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS seller_id VARCHAR(40);
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS delivery_charge NUMERIC(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS seller_notes TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS material_id VARCHAR(40);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS seller_id VARCHAR(40);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS buyer_id VARCHAR(40);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS gst_amount NUMERIC(12, 2) DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS freight_amount NUMERIC(12, 2) DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS carrier VARCHAR(120);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(120);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS dispute_reason TEXT;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS sender_id VARCHAR(40);
ALTER TABLE messages ADD COLUMN IF NOT EXISTS rfq_ref VARCHAR(40);
ALTER TABLE messages ADD COLUMN IF NOT EXISTS material_ref VARCHAR(40);
ALTER TABLE moderation_queue ADD COLUMN IF NOT EXISTS target_id VARCHAR(40);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_materials_category ON materials(category);
CREATE INDEX IF NOT EXISTS idx_materials_seller ON materials(seller_id, seller_name);
CREATE INDEX IF NOT EXISTS idx_materials_status ON materials(status);
CREATE INDEX IF NOT EXISTS idx_rfqs_buyer ON rfqs(buyer_id, buyer_name);
CREATE INDEX IF NOT EXISTS idx_rfqs_status ON rfqs(status);
CREATE INDEX IF NOT EXISTS idx_quotations_rfq ON quotations(rfq_id);
CREATE INDEX IF NOT EXISTS idx_quotations_seller ON quotations(seller_id, seller_name);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders(buyer_id, buyer_name);
CREATE INDEX IF NOT EXISTS idx_orders_seller ON orders(seller_id, seller_name);
CREATE INDEX IF NOT EXISTS idx_messages_thread ON messages(thread_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_ts ON audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_feedbacks_seller ON seller_feedbacks(seller_id, seller_name);
CREATE INDEX IF NOT EXISTS idx_feedbacks_buyer ON seller_feedbacks(buyer_id, buyer_name);
CREATE INDEX IF NOT EXISTS idx_feedbacks_status ON seller_feedbacks(status);

-- Primary Admin Seed Account (Anvi — bcrypt hashed password)
INSERT INTO users (id, email, password, name, role, company, designation, verified, suspended, phone, location, gstin)
VALUES (
  'USR-ADMIN-ANVI',
  'anvi@admin.in',
  '$2b$10$qjF/hHyazglslqt/ldsHVuttZe4EV8BG4UxXu29oAXcAdr2GZh2Wy',
  'Anvi',
  'admin',
  'TradeLink Operations Center',
  'Platform Super Administrator',
  TRUE,
  FALSE,
  '+91 98000 00001',
  'India',
  '07AAACT2026A1Z5'
)
ON CONFLICT (email) DO NOTHING;
