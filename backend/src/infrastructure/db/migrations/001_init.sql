CREATE TABLE IF NOT EXISTS routes (
  id SERIAL PRIMARY KEY,
  route_id TEXT NOT NULL UNIQUE,
  ship_id TEXT NOT NULL UNIQUE,
  vessel_type TEXT NOT NULL,
  fuel_type TEXT NOT NULL,
  year INT NOT NULL,
  ghg_intensity NUMERIC(10,4) NOT NULL,
  fuel_consumption NUMERIC(12,2) NOT NULL,
  distance NUMERIC(12,2) NOT NULL,
  total_emissions NUMERIC(12,2) NOT NULL,
  is_baseline BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS ship_compliance (
  id SERIAL PRIMARY KEY,
  ship_id TEXT NOT NULL,
  year INT NOT NULL,
  cb_gco2eq NUMERIC(16,2) NOT NULL,
  UNIQUE (ship_id, year)
);

CREATE TABLE IF NOT EXISTS bank_entries (
  id SERIAL PRIMARY KEY,
  ship_id TEXT NOT NULL,
  year INT NOT NULL,
  amount_gco2eq NUMERIC(16,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS pools (
  id SERIAL PRIMARY KEY,
  year INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pool_members (
  id SERIAL PRIMARY KEY,
  pool_id INT NOT NULL REFERENCES pools(id) ON DELETE CASCADE,
  ship_id TEXT NOT NULL,
  cb_before NUMERIC(16,2) NOT NULL,
  cb_after NUMERIC(16,2) NOT NULL
);
