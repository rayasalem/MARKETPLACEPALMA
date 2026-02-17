
-- =============================================================================
-- PALMA MVP DATABASE SETUP SCRIPT
-- =============================================================================
-- Instructions:
-- 1. Go to your Supabase Project Dashboard -> SQL Editor.
-- 2. Paste this entire script and click "Run".
-- 3. This will create all necessary tables and populate them with mock data.
-- =============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================================
-- 1. TABLE CREATION
-- =============================================================================

-- USERS
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL CHECK (role IN ('ADMIN', 'MERCHANT', 'BROKER', 'STUDENT', 'CUSTOMER')),
    status TEXT DEFAULT 'PENDING',
    is_approved BOOLEAN DEFAULT FALSE,
    password TEXT, -- For MVP mock auth
    city TEXT,
    company_name TEXT,
    university TEXT,
    logo_url TEXT,
    profile_image TEXT,
    bio TEXT,
    balance NUMERIC DEFAULT 0,
    clicks INT DEFAULT 0,
    registration_date TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- MERCHANT PROFILES
CREATE TABLE IF NOT EXISTS public.merchant_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    business_name TEXT,
    phone TEXT,
    city TEXT,
    city_id INT,
    village_id INT,
    region_id INT,
    business_address TEXT,
    business_description TEXT,
    logo_url TEXT
);

-- PRODUCTS
CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY DEFAULT ('PRD-' || substring(uuid_generate_v4()::text, 1, 8)),
    merchant_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    price_ils NUMERIC NOT NULL,
    stock INT DEFAULT 0,
    image_url TEXT,
    images TEXT[],
    category TEXT,
    sku TEXT,
    weight NUMERIC,
    dimensions TEXT,
    tags TEXT[],
    is_active BOOLEAN DEFAULT TRUE,
    is_bestseller BOOLEAN DEFAULT FALSE,
    rating NUMERIC DEFAULT 0,
    review_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ORDERS
CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY DEFAULT ('ORD-' || substring(uuid_generate_v4()::text, 1, 8)),
    customer_id UUID REFERENCES public.users(id) SET NULL,
    merchant_id UUID REFERENCES public.users(id) SET NULL,
    total_amount NUMERIC NOT NULL,
    status TEXT DEFAULT 'PENDING',
    shipping_name TEXT,
    shipping_phone TEXT,
    shipping_address TEXT,
    payment_method TEXT,
    date TIMESTAMPTZ DEFAULT NOW(),
    
    -- Shipping / FlashLine Fields
    delivery_id TEXT,
    delivery_status TEXT,
    barcode_image TEXT,
    shipment_cost NUMERIC,
    tracking_number TEXT,
    expected_delivery_date TIMESTAMPTZ,
    awb_url TEXT,
    
    destination_city_id INT,
    destination_village_id INT,
    destination_region_id INT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ORDER ITEMS
CREATE TABLE IF NOT EXISTS public.order_items (
    id TEXT PRIMARY KEY DEFAULT ('ITM-' || substring(uuid_generate_v4()::text, 1, 8)),
    order_id TEXT REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id TEXT REFERENCES public.products(id) SET NULL,
    quantity INT NOT NULL,
    price NUMERIC NOT NULL
);

-- WITHDRAWALS
CREATE TABLE IF NOT EXISTS public.withdrawals (
    id TEXT PRIMARY KEY DEFAULT ('WTH-' || substring(uuid_generate_v4()::text, 1, 8)),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    amount NUMERIC NOT NULL,
    status TEXT DEFAULT 'PENDING',
    date TIMESTAMPTZ DEFAULT NOW()
);

-- COMMISSIONS (For Brokers/Students)
CREATE TABLE IF NOT EXISTS public.commissions (
    id TEXT PRIMARY KEY DEFAULT ('COM-' || substring(uuid_generate_v4()::text, 1, 8)),
    broker_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    order_id TEXT REFERENCES public.orders(id) SET NULL,
    amount NUMERIC NOT NULL,
    status TEXT DEFAULT 'PENDING',
    date TIMESTAMPTZ DEFAULT NOW()
);

-- SHARED PRODUCTS (Broker Portfolio)
CREATE TABLE IF NOT EXISTS public.shared_products (
    id TEXT PRIMARY KEY DEFAULT ('SHR-' || substring(uuid_generate_v4()::text, 1, 8)),
    broker_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    product_id TEXT REFERENCES public.products(id) ON DELETE CASCADE,
    marketing_title TEXT,
    marketing_description TEXT,
    custom_discount_text TEXT,
    clicks INT DEFAULT 0,
    sales INT DEFAULT 0,
    is_featured BOOLEAN DEFAULT FALSE,
    shared_at TIMESTAMPTZ DEFAULT NOW()
);

-- REVIEWS
CREATE TABLE IF NOT EXISTS public.reviews (
    id TEXT PRIMARY KEY DEFAULT ('REV-' || substring(uuid_generate_v4()::text, 1, 8)),
    product_id TEXT REFERENCES public.products(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES public.users(id) SET NULL,
    customer_name TEXT,
    rating NUMERIC NOT NULL,
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- TRANSACTIONS
CREATE TABLE IF NOT EXISTS public.transactions (
    id TEXT PRIMARY KEY DEFAULT ('TRX-' || substring(uuid_generate_v4()::text, 1, 8)),
    order_id TEXT REFERENCES public.orders(id) SET NULL,
    amount NUMERIC NOT NULL,
    type TEXT NOT NULL, -- PAYMENT, REFUND, COMMISSION
    status TEXT DEFAULT 'COMPLETED',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- 2. SECURITY & PERMISSIONS
-- =============================================================================

-- Disable RLS for MVP simplicity
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.products DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.commissions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_products DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions DISABLE ROW LEVEL SECURITY;

-- Grant permissions
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;

-- =============================================================================
-- 3. MOCK DATA INSERTION
-- =============================================================================

-- Helper Function to get UUIDs (Simulated variables in SQL block)
DO $$
DECLARE
    -- Admins
    admin_id UUID := 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
    
    -- Merchants
    merch1_id UUID := 'm1eebc99-9c0b-4ef8-bb6d-6bb9bd380m11';
    merch2_id UUID := 'm2eebc99-9c0b-4ef8-bb6d-6bb9bd380m22';
    merch3_id UUID := 'm3eebc99-9c0b-4ef8-bb6d-6bb9bd380m33';
    
    -- Brokers/Students
    broker1_id UUID := 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b11';
    student1_id UUID := 's1eebc99-9c0b-4ef8-bb6d-6bb9bd380s11';
    
    -- Customers
    cust1_id UUID := 'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380c11';
    cust2_id UUID := 'c2eebc99-9c0b-4ef8-bb6d-6bb9bd380c22';
    
    -- Product IDs (Text)
    prod1_id TEXT := 'PRD-JACKET-01';
    prod2_id TEXT := 'PRD-SHOES-01';
    prod3_id TEXT := 'PRD-BAG-01';
    prod4_id TEXT := 'PRD-TECH-01';
    prod5_id TEXT := 'PRD-WATCH-01';
    
    -- Order IDs
    ord1_id TEXT := 'ORD-1001';
    ord2_id TEXT := 'ORD-1002';

BEGIN

    -- 3.1 USERS
    INSERT INTO public.users (id, email, name, phone, role, status, is_approved, password, city, company_name, university, balance, clicks) VALUES
    -- Admin
    (admin_id, 'admin@palma.com', 'Palma Admin', '0599000000', 'ADMIN', 'APPROVED', TRUE, 'password', 'Ramallah', 'Palma HQ', NULL, 0, 0),
    
    -- Merchants
    (merch1_id, 'merchant@store.com', 'Sami Merchant', '0599111111', 'MERCHANT', 'APPROVED', TRUE, 'password', 'Ramallah', 'Fashion Store', NULL, 1500, 0),
    (merch2_id, 'tech@store.com', 'Rami Tech', '0599222222', 'MERCHANT', 'APPROVED', TRUE, 'password', 'Nablus', 'Tech Zone', NULL, 3400, 0),
    (merch3_id, 'beauty@store.com', 'Layla Beauty', '0599333333', 'MERCHANT', 'PENDING', FALSE, 'password', 'Hebron', 'Glow Cosmetics', NULL, 0, 0),
    
    -- Brokers & Students
    (broker1_id, 'broker@deals.com', 'Rana Broker', '0569444444', 'BROKER', 'APPROVED', TRUE, 'password', 'Jenin', 'Top Deals Marketing', NULL, 450, 120),
    (student1_id, 'student@uni.edu', 'Ali Student', '0569555555', 'STUDENT', 'APPROVED', TRUE, 'password', 'Birzeit', NULL, 'Birzeit University', 55, 30),
    
    -- Customers
    (cust1_id, 'customer@palma.com', 'Ahmed Customer', '0599666666', 'CUSTOMER', 'APPROVED', TRUE, 'password', 'Jericho', NULL, NULL, 0, 0),
    (cust2_id, 'sarah@mail.com', 'Sarah Shopper', '0599777777', 'CUSTOMER', 'APPROVED', TRUE, 'password', 'Bethlehem', NULL, NULL, 0, 0)
    ON CONFLICT (id) DO NOTHING;

    -- 3.2 MERCHANT PROFILES
    INSERT INTO public.merchant_profiles (user_id, business_name, phone, city, city_id, village_id, region_id, business_address, business_description, logo_url) VALUES
    (merch1_id, 'Fashion Store', '0599111111', 'Ramallah', 1, 101, 1, 'Al-Irsal St, Ramallah', 'The best fashion in town.', 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=200&q=80'),
    (merch2_id, 'Tech Zone', '0599222222', 'Nablus', 2, 201, 1, 'Rafidia St, Nablus', 'Latest gadgets and electronics.', 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=200&q=80')
    ON CONFLICT DO NOTHING; -- No PK constraint on user_id, but usually 1-1. UUID handles uniqueness.

    -- 3.3 PRODUCTS
    INSERT INTO public.products (id, merchant_id, name, description, price_ils, stock, category, image_url, images, is_bestseller, rating, review_count) VALUES
    (prod1_id, merch1_id, 'Winter Jacket', 'Premium waterproof winter jacket.', 250, 15, 'fashion', 'https://images.unsplash.com/photo-1551028919-ac66c5f8b6b9?w=400&q=80', ARRAY['https://images.unsplash.com/photo-1551028919-ac66c5f8b6b9?w=400&q=80'], TRUE, 4.8, 12),
    (prod2_id, merch1_id, 'Running Shoes', 'Comfortable sports shoes.', 180, 20, 'fashion', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80', ARRAY['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80'], FALSE, 4.2, 5),
    (prod3_id, merch1_id, 'Leather Bag', 'Handcrafted leather bag.', 320, 5, 'fashion', 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&q=80', ARRAY['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&q=80'], FALSE, 5.0, 3),
    (prod4_id, merch2_id, 'Wireless Headphones', 'Noise cancelling headphones.', 450, 30, 'electronics', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80', ARRAY['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80'], TRUE, 4.7, 45),
    (prod5_id, merch2_id, 'Smart Watch', 'Fitness tracker and smartwatch.', 299, 12, 'electronics', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80', ARRAY['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80'], FALSE, 4.0, 8)
    ON CONFLICT (id) DO NOTHING;

    -- 3.4 ORDERS
    INSERT INTO public.orders (id, customer_id, merchant_id, total_amount, status, shipping_name, shipping_phone, shipping_address, payment_method, delivery_status, tracking_number, destination_city_id, destination_village_id) VALUES
    (ord1_id, cust1_id, merch1_id, 250, 'SHIPPED', 'Ahmed Customer', '0599666666', 'Main St, Jericho', 'COD', 'IN_TRANSIT', 'FL-TRACK-001', 7, 701),
    (ord2_id, cust2_id, merch2_id, 450, 'PENDING', 'Sarah Shopper', '0599777777', 'Manger Sq, Bethlehem', 'COD', NULL, NULL, 6, 601)
    ON CONFLICT (id) DO NOTHING;

    -- 3.5 ORDER ITEMS
    INSERT INTO public.order_items (order_id, product_id, quantity, price) VALUES
    (ord1_id, prod1_id, 1, 250),
    (ord2_id, prod4_id, 1, 450)
    ON CONFLICT DO NOTHING; -- No manual ID, UUID default.

    -- 3.6 COMMISSIONS (Mock for Broker 1)
    INSERT INTO public.commissions (broker_id, order_id, amount, status) VALUES
    (broker1_id, ord1_id, 12.5, 'PENDING') -- 5% commission on 250
    ON CONFLICT DO NOTHING;

    -- 3.7 SHARED PRODUCTS (Broker Portfolio)
    INSERT INTO public.shared_products (broker_id, product_id, marketing_title, marketing_description, clicks, sales, is_featured) VALUES
    (broker1_id, prod4_id, 'Best Headphones 2024', 'Amazing sound quality, perfect for gym!', 45, 1, TRUE),
    (broker1_id, prod1_id, 'Warmest Jacket', 'Winter is coming, get prepared.', 20, 1, FALSE)
    ON CONFLICT DO NOTHING;

    -- 3.8 WITHDRAWALS
    INSERT INTO public.withdrawals (user_id, amount, status) VALUES
    (merch1_id, 1000, 'APPROVED'),
    (broker1_id, 200, 'PENDING')
    ON CONFLICT DO NOTHING;

END $$;

-- =============================================================================
-- END OF SCRIPT
-- =============================================================================
