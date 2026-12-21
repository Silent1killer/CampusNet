CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','landlord','admin')),
  college TEXT,
  budget INT,
  preferred_locality TEXT,
  preferences JSONB,  -- {sleep:1-3, cleanliness:1-5, guests:1-5, smoking:bool, amenities:[...]}
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE listings (
  id SERIAL PRIMARY KEY,
  owner_id INT REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  locality TEXT NOT NULL,
  rent INT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('PG','Shared room','Private room','1BHK','2BHK')),
  amenities TEXT[] DEFAULT '{}',
  description TEXT,
  available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE resources (
  id SERIAL PRIMARY KEY,
  owner_id INT REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Books','Furniture','Electronics','Kitchen','Other')),
  mode TEXT NOT NULL CHECK (mode IN ('lend','rent','sell')),
  price INT DEFAULT 0,
  locality TEXT,
  status TEXT DEFAULT 'available' CHECK (status IN ('available','reserved')),
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE resource_requests (
  id SERIAL PRIMARY KEY,
  resource_id INT REFERENCES resources(id) ON DELETE CASCADE,
  requester_id INT REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','declined')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (resource_id, requester_id)
);
CREATE INDEX ON listings (locality, rent);
CREATE INDEX ON resources (category, mode);
