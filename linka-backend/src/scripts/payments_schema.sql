-- =====================================================
-- PAYMENT METHODS - Tanzania (Mobile Money + Banks + Cash + Wallet)
-- =====================================================

CREATE TABLE IF NOT EXISTS payment_providers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    category VARCHAR(30) NOT NULL,
    logo_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INT DEFAULT 0,
    config JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_payment_methods (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    provider_id INT REFERENCES payment_providers(id),
    account_identifier VARCHAR(100) NOT NULL,
    account_name VARCHAR(200),
    is_default BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bank_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    bank_name VARCHAR(50) NOT NULL,
    account_number VARCHAR(50) NOT NULL,
    account_name VARCHAR(200) NOT NULL,
    branch_code VARCHAR(20),
    is_verified BOOLEAN DEFAULT FALSE,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_method_type VARCHAR(30);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS bank_reference VARCHAR(100);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS control_number VARCHAR(50);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS cash_receipt_number VARCHAR(50);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS confirmed_by UUID REFERENCES users(id);

CREATE TABLE IF NOT EXISTS payment_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id),
    user_id UUID REFERENCES users(id),
    amount DECIMAL(15,2) NOT NULL,
    payment_method VARCHAR(30) NOT NULL,
    control_number VARCHAR(50) UNIQUE,
    bank_reference VARCHAR(100),
    status VARCHAR(20) DEFAULT 'pending',
    expires_at TIMESTAMP,
    confirmed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    balance DECIMAL(15,2) DEFAULT 0,
    pending_balance DECIMAL(15,2) DEFAULT 0,
    total_earned DECIMAL(15,2) DEFAULT 0,
    total_spent DECIMAL(15,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id UUID REFERENCES wallets(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    balance_after DECIMAL(15,2) NOT NULL,
    reference VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO payment_providers (name, display_name, category, sort_order, config) VALUES
('mpesa', 'M-Pesa', 'mobile_money', 1, '{"supports_stk": true, "supports_paybill": true}'),
('airtel_money', 'Airtel Money', 'mobile_money', 2, '{"supports_stk": true}'),
('tigo_pesa', 'Tigo Pesa', 'mobile_money', 3, '{"supports_stk": true}'),
('halopesa', 'HaloPesa', 'mobile_money', 4, '{"supports_stk": false, "supports_ussd": true}'),
('mix_by_yas', 'Mix by Yas', 'mobile_money', 5, '{"supports_api": true}'),
('nmb', 'NMB Bank', 'bank', 10, '{"supports_control_number": true, "supports_api": true}'),
('crdb', 'CRDB Bank', 'bank', 11, '{"supports_control_number": true, "supports_api": true}'),
('azania', 'Azania Bank', 'bank', 12, '{"supports_control_number": true}'),
('cbt', 'CBT (CRDB)', 'bank', 13, '{"supports_control_number": true}'),
('exim', 'EXIM Bank', 'bank', 14, '{"supports_control_number": true}'),
('nbc', 'NBC Bank', 'bank', 15, '{"supports_control_number": true}'),
('cash', 'Cash on Delivery / Pickup', 'cash', 20, '{"requires_manual_confirmation": true}'),
('wallet', 'LINKA Wallet', 'wallet', 21, '{"instant": true}')
ON CONFLICT (name) DO NOTHING;
