-- StudyZone V2.0.0 Initial PostgreSQL Schema
-- All timestamps stored in UTC (TIMESTAMPTZ). Currency defaults to INR, Timezone to Asia/Kolkata.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- ==========================================
-- 1. TENANCY & SAAS ADMINISTRATION
-- ==========================================
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(160) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    currency VARCHAR(8) NOT NULL DEFAULT 'INR',
    saas_plan VARCHAR(32) NOT NULL DEFAULT 'STARTER',
    status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    contact_email VARCHAR(160) NOT NULL,
    contact_phone VARCHAR(32),
    address TEXT,
    logo_url TEXT,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 2. BRANCHES
-- ==========================================
CREATE TABLE branches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    name VARCHAR(160) NOT NULL,
    code VARCHAR(32) NOT NULL,
    address TEXT,
    phone VARCHAR(32),
    email VARCHAR(160),
    opening_time TIME NOT NULL DEFAULT '06:00:00',
    closing_time TIME NOT NULL DEFAULT '23:00:00',
    status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, code)
);
CREATE INDEX idx_branches_tenant ON branches(tenant_id);

-- ==========================================
-- 3. IDENTITY & RBAC
-- ==========================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID REFERENCES branches(id),
    full_name VARCHAR(160) NOT NULL,
    email VARCHAR(160) NOT NULL,
    phone VARCHAR(32),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(40) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    failed_login_attempts INT NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, email)
);
CREATE INDEX idx_users_tenant ON users(tenant_id);

CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    user_id UUID NOT NULL REFERENCES users(id),
    refresh_token_hash VARCHAR(128) NOT NULL UNIQUE,
    ip_address VARCHAR(64),
    user_agent TEXT,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_sessions_user ON user_sessions(user_id);

-- ==========================================
-- 4. WORKSPACE HIERARCHY & FLOOR PLANS
-- ==========================================
CREATE TABLE buildings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    name VARCHAR(120) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE floors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    building_id UUID NOT NULL REFERENCES buildings(id),
    name VARCHAR(120) NOT NULL,
    level_number INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    floor_id UUID NOT NULL REFERENCES floors(id),
    name VARCHAR(120) NOT NULL,
    room_type VARCHAR(40) NOT NULL DEFAULT 'READING_ROOM',
    width_px INT NOT NULL DEFAULT 1200,
    height_px INT NOT NULL DEFAULT 800,
    grid_size INT NOT NULL DEFAULT 20,
    has_ac BOOLEAN NOT NULL DEFAULT FALSE,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE floor_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    room_id UUID NOT NULL REFERENCES rooms(id),
    version_number INT NOT NULL DEFAULT 1,
    status VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    elements_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    published_at TIMESTAMPTZ,
    created_by UUID REFERENCES users(id),
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_floor_plans_room ON floor_plans(tenant_id, room_id);

-- ==========================================
-- 5. SEATS & MAINTENANCE
-- ==========================================
CREATE TABLE seats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    room_id UUID NOT NULL REFERENCES rooms(id),
    seat_code VARCHAR(32) NOT NULL,
    zone_name VARCHAR(64),
    seat_type VARCHAR(32) NOT NULL DEFAULT 'DESK',
    has_power BOOLEAN NOT NULL DEFAULT TRUE,
    has_ac BOOLEAN NOT NULL DEFAULT FALSE,
    is_accessible BOOLEAN NOT NULL DEFAULT FALSE,
    physical_status VARCHAR(24) NOT NULL DEFAULT 'AVAILABLE',
    x_pos DOUBLE PRECISION NOT NULL DEFAULT 0,
    y_pos DOUBLE PRECISION NOT NULL DEFAULT 0,
    width DOUBLE PRECISION NOT NULL DEFAULT 56,
    height DOUBLE PRECISION NOT NULL DEFAULT 48,
    rotation DOUBLE PRECISION NOT NULL DEFAULT 0,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, room_id, seat_code)
);
CREATE INDEX idx_seats_branch_room ON seats(tenant_id, branch_id, room_id);

-- ==========================================
-- 6. SHIFTS & MEMBERS & MEMBERSHIP PLANS
-- ==========================================
CREATE TABLE shifts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    name VARCHAR(80) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    crosses_midnight BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_shifts_branch ON shifts(tenant_id, branch_id);

CREATE TABLE members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    user_id UUID REFERENCES users(id),
    member_code VARCHAR(32) NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    mobile VARCHAR(32) NOT NULL,
    email VARCHAR(160),
    institution VARCHAR(160),
    course VARCHAR(160),
    exam_category VARCHAR(120),
    emergency_contact VARCHAR(160),
    address TEXT,
    photo_url TEXT,
    locker_number VARCHAR(32),
    notes TEXT,
    joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, member_code),
    UNIQUE (tenant_id, branch_id, mobile)
);
CREATE INDEX idx_members_tenant_branch ON members(tenant_id, branch_id);

CREATE TABLE membership_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    name VARCHAR(120) NOT NULL,
    duration_unit VARCHAR(24) NOT NULL DEFAULT 'MONTHLY',
    duration_value INT NOT NULL DEFAULT 1,
    seat_mode VARCHAR(24) NOT NULL DEFAULT 'FIXED',
    seat_tier VARCHAR(32) NOT NULL DEFAULT 'STANDARD',
    price NUMERIC(12, 2) NOT NULL,
    joining_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
    security_deposit NUMERIC(12, 2) NOT NULL DEFAULT 0,
    grace_days INT NOT NULL DEFAULT 3,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    member_id UUID NOT NULL REFERENCES members(id),
    plan_id UUID NOT NULL REFERENCES membership_plans(id),
    shift_id UUID REFERENCES shifts(id),
    agreed_price NUMERIC(12, 2) NOT NULL,
    discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    deposit_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    grace_until DATE NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_memberships_member ON memberships(tenant_id, member_id);

-- ==========================================
-- 7. SEAT ALLOCATIONS & TRANSFERS (WITH EXCLUSION CONSTRAINT)
-- ==========================================
CREATE TABLE seat_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    seat_id UUID NOT NULL REFERENCES seats(id),
    member_id UUID NOT NULL REFERENCES members(id),
    membership_id UUID REFERENCES memberships(id),
    shift_id UUID REFERENCES shifts(id),
    start_at TIMESTAMPTZ NOT NULL,
    end_at TIMESTAMPTZ NOT NULL,
    allocation_range TSTZRANGE GENERATED ALWAYS AS (tstzrange(start_at, end_at, '[)')) STORED,
    status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (end_at > start_at),
    EXCLUDE USING gist (
        seat_id WITH =,
        allocation_range WITH &&
    ) WHERE (status = 'ACTIVE')
);
CREATE INDEX idx_allocations_seat ON seat_allocations(tenant_id, seat_id, status);
CREATE INDEX idx_allocations_member ON seat_allocations(tenant_id, member_id, status);

CREATE TABLE seat_transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    member_id UUID NOT NULL REFERENCES members(id),
    from_seat_id UUID NOT NULL REFERENCES seats(id),
    to_seat_id UUID NOT NULL REFERENCES seats(id),
    reason TEXT,
    prorated_adjustment NUMERIC(12, 2) NOT NULL DEFAULT 0,
    performed_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 8. BILLING, PAYMENTS & EXPENSES
-- ==========================================
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    member_id UUID NOT NULL REFERENCES members(id),
    membership_id UUID REFERENCES memberships(id),
    invoice_number VARCHAR(48) NOT NULL,
    idempotency_key VARCHAR(120),
    subtotal NUMERIC(12, 2) NOT NULL,
    discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    late_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL,
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    due_date DATE NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'UNPAID',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, invoice_number)
);
CREATE UNIQUE INDEX uq_invoice_idempotency ON invoices(tenant_id, idempotency_key) WHERE idempotency_key IS NOT NULL;

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    member_id UUID NOT NULL REFERENCES members(id),
    invoice_id UUID REFERENCES invoices(id),
    receipt_number VARCHAR(48) NOT NULL,
    idempotency_key VARCHAR(120),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    method VARCHAR(32) NOT NULL DEFAULT 'CASH',
    reference_no VARCHAR(120),
    status VARCHAR(24) NOT NULL DEFAULT 'COMPLETED',
    collected_by UUID REFERENCES users(id),
    paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, receipt_number)
);
CREATE UNIQUE INDEX uq_payment_idempotency ON payments(tenant_id, idempotency_key) WHERE idempotency_key IS NOT NULL;

CREATE TABLE financial_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    entry_type VARCHAR(32) NOT NULL,
    reference_type VARCHAR(32) NOT NULL,
    reference_id UUID NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    description TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_ledger_tenant_branch ON financial_ledger(tenant_id, branch_id, created_at);

CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    category VARCHAR(48) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    expense_date DATE NOT NULL,
    vendor_name VARCHAR(160),
    notes TEXT,
    recorded_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_expenses_branch_date ON expenses(tenant_id, branch_id, expense_date);

-- ==========================================
-- 9. MEMBERSHIP CARDS & ATTENDANCE
-- ==========================================
CREATE TABLE membership_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    member_id UUID NOT NULL REFERENCES members(id),
    card_number VARCHAR(48) NOT NULL,
    qr_token_hash VARCHAR(128) NOT NULL UNIQUE,
    status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    UNIQUE (tenant_id, card_number)
);

CREATE TABLE attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    member_id UUID NOT NULL REFERENCES members(id),
    seat_id UUID REFERENCES seats(id),
    check_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    check_out_at TIMESTAMPTZ,
    duration_minutes INT,
    method VARCHAR(24) NOT NULL DEFAULT 'QR',
    corrected BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT
);
CREATE UNIQUE INDEX uq_active_attendance ON attendance_records(tenant_id, member_id) WHERE check_out_at IS NULL;

-- ==========================================
-- 10. RESERVATIONS, NOTIFICATIONS, OUTBOX & AUDIT
-- ==========================================
CREATE TABLE reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    seat_id UUID REFERENCES seats(id),
    shift_id UUID REFERENCES shifts(id),
    applicant_name VARCHAR(160) NOT NULL,
    applicant_mobile VARCHAR(32) NOT NULL,
    desired_start_date DATE NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'HOLD',
    hold_expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    member_id UUID REFERENCES members(id),
    channel VARCHAR(24) NOT NULL DEFAULT 'IN_APP',
    title VARCHAR(160) NOT NULL,
    body TEXT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    scheduled_for TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE outbox_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    aggregate_type VARCHAR(64) NOT NULL,
    aggregate_id UUID NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    payload JSONB NOT NULL,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_outbox_unpublished ON outbox_events(published, created_at) WHERE published = FALSE;

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    actor_user_id UUID,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(64) NOT NULL,
    entity_id UUID,
    details JSONB,
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_tenant ON audit_logs(tenant_id, created_at DESC);
