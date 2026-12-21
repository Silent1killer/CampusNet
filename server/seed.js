// Adds sample Mangalore data. Run with: npm run seed  (this RESETS data.json)
// Logins (password for all: password123): landlord1@demo.com, landlord2@demo.com, landlord3@demo.com, asha@demo.com ... (see list below)
import bcrypt from 'bcryptjs';
import { data, insert, save } from './db.js';

Object.assign(data, { users: [], listings: [], resources: [], requests: [], inquiries: [], seq: {} });
const hash = await bcrypt.hash('password123', 10);
const user = (name, email, role, extra = {}) => insert('users', { name, email, password_hash: hash, role, college: null, budget: null, preferred_locality: null, preferences: null, ...extra });

// ---- landlords ----
const [L1, L2, L3] = [
  user('Mr. Shetty', 'landlord1@demo.com', 'landlord', { phone: '9845012301' }),
  user('Mrs. D\'Souza', 'landlord2@demo.com', 'landlord', { phone: '9845012302' }),
  user('Mr. Hegde', 'landlord3@demo.com', 'landlord', { phone: '9845012303' }),
];

// ---- students: [name, email, college, budget, locality, sleep, clean, guests, smoking, amenities] ----
const students = [
  ['Asha Rao', 'asha@demo.com', 'St Aloysius College', 6000, 'Kodialbail', 2, 4, 2, false, ['WiFi', 'Food included']],
  ['Ravi Kumar', 'ravi@demo.com', 'NITK Surathkal', 7000, 'Surathkal', 3, 3, 4, false, ['WiFi', 'Study desk']],
  ['Fathima Noor', 'fathima@demo.com', 'Yenepoya University', 5500, 'Deralakatte', 1, 5, 1, false, ['Laundry', 'Food included']],
  ['Joel Pinto', 'joel@demo.com', 'Father Muller Medical College', 8000, 'Kankanady', 2, 3, 3, false, ['WiFi', 'AC']],
  ['Sneha Bhat', 'sneha@demo.com', 'KMC Mangalore', 9000, 'Attavar', 1, 4, 2, false, ['AC', 'Power backup']],
  ['Karthik Naik', 'karthik@demo.com', 'Srinivas Institute of Technology', 5000, 'Mannagudda', 3, 2, 5, true, ['WiFi']],
  ['Divya Shenoy', 'divya@demo.com', 'Mangalore University', 4500, 'Konaje', 2, 4, 2, false, ['Food included', 'Laundry']],
  ['Imran Khan', 'imran@demo.com', 'SDM Law College', 6500, 'Kadri', 2, 3, 3, false, ['WiFi', 'Parking']],
].map(([name, email, college, budget, preferred_locality, sleep, cleanliness, guests, smoking, amenities], i) =>
  user(name, email, 'student', { college, budget, preferred_locality, phone: `98860${10000 + i * 1111}`, looking: true, preferences: { sleep, cleanliness, guests, smoking, amenities } }));

// ---- listings: [owner, title, locality, rent, type, amenities, near, description] ----
const listings = [
  [L1, 'Boys PG with home-cooked meals', 'Kodialbail', 6500, 'PG', ['WiFi', 'Food included', 'Laundry'], 'St Aloysius College (10 min walk)', 'Twin-sharing rooms, 3 meals a day, weekly cleaning.'],
  [L1, 'Girls PG, safe and quiet', 'Kodialbail', 7000, 'PG', ['WiFi', 'Food included', 'Power backup'], 'Hampankatta bus stand', 'CCTV, warden on site, gate closes at 9:30 pm.'],
  [L1, 'Single room near Hampankatta', 'Hampankatta', 8500, 'Private room', ['WiFi', 'AC', 'Study desk'], 'Mangalore Central Railway Station', 'Attached bathroom, 2nd floor, quiet lane.'],
  [L1, '1BHK flat in the city centre', 'Lalbagh', 12500, '1BHK', ['Parking', 'Power backup'], 'Lalbagh circle', 'Semi-furnished, good for two sharing students.'],
  [L2, 'Shared room for medical students', 'Kankanady', 4500, 'Shared room', ['WiFi', 'Study desk', 'Laundry'], 'Father Muller Medical College (5 min)', 'Three-sharing, 24-hour water, mess nearby.'],
  [L2, 'AC twin-sharing PG', 'Kankanady', 7500, 'PG', ['AC', 'WiFi', 'Food included'], 'Kankanady market', 'Air-conditioned rooms, breakfast and dinner included.'],
  [L2, '2BHK for four students', 'Attavar', 18000, '2BHK', ['Parking', 'Power backup', 'AC'], 'KMC Mangalore (8 min walk)', 'Fully furnished, split rent to about 4,500 each.'],
  [L2, 'Budget shared room', 'Mannagudda', 3500, 'Shared room', ['WiFi'], 'Srinivas Institute bus route', 'Four-sharing, basic but clean. Ideal for first years.'],
  [L2, 'PG with study hall', 'Bejai', 6000, 'PG', ['WiFi', 'Study desk', 'Food included'], 'Bejai church road', 'Common study hall open till 11 pm.'],
  [L3, 'Hostel-style PG near NITK', 'Surathkal', 5500, 'PG', ['WiFi', 'Food included', 'Study desk'], 'NITK Surathkal (walkable)', 'Popular with engineering students, fast WiFi.'],
  [L3, 'Shared flat for 3 students', 'Surathkal', 4000, 'Shared room', ['WiFi', 'Parking'], 'Surathkal beach road', 'Independent flat, cook available on request.'],
  [L3, '1BHK near Mangalore University', 'Konaje', 8000, '1BHK', ['Parking', 'Power backup'], 'Mangalore University gate', 'Unfurnished, ground floor, plenty of space.'],
  [L3, 'Girls PG near Yenepoya', 'Deralakatte', 5500, 'PG', ['WiFi', 'Food included', 'Laundry'], 'Yenepoya University (5 min)', 'Hot water, security guard, vegetarian and non-veg meals.'],
  [L3, 'Single room with attached bath', 'Deralakatte', 7000, 'Private room', ['WiFi', 'AC'], 'Yenepoya University', 'Newly built, separate entrance.'],
  [L1, 'Furnished 1BHK near Pandeshwar', 'Pandeshwar', 11000, '1BHK', ['Parking', 'AC', 'WiFi'], 'Pandeshwar bus stop', 'Fully furnished with fridge and washing machine.'],
  [L2, 'Shared room, beach side', 'Ullal', 3800, 'Shared room', ['WiFi'], 'Ullal beach', 'Breezy, quiet area, bus every 10 minutes to the city.'],
  [L3, 'PG near Kadri park', 'Kadri', 6200, 'PG', ['WiFi', 'Food included', 'Study desk'], 'Kadri temple road', 'Shared bathrooms, 3 meals, silent study hours.'],
  [L1, 'Two-room flat in Jeppu', 'Jeppu', 14000, '2BHK', ['Parking', 'Power backup'], 'Jeppu market', 'Near Kankanady and the city centre, good for 3 sharing.'],
  [L2, 'Room near Kottara Chowki', 'Kottara', 5000, 'Shared room', ['WiFi', 'Laundry'], 'A.J. Institute (10 min)', 'Two-sharing, home-style food available nearby.'],
  [L3, 'Premium single room in Bondel', 'Bondel', 9500, 'Private room', ['AC', 'WiFi', 'Parking', 'Power backup'], 'Bondel junction', 'Fully furnished, good for working students and interns.'],
];
const rooms = listings.map(([o, title, locality, rent, type, amenities, near, description]) =>
  insert('listings', { owner_id: o.id, title, locality, rent, type, amenities, near, description, available: true }));

// ---- resources: [student index, title, category, mode, price, locality] ----
[
  [0, 'Engineering Mathematics textbook', 'Books', 'lend', 0, 'Kodialbail'],
  [1, 'Data Structures notes and textbook', 'Books', 'sell', 250, 'Surathkal'],
  [2, 'Anatomy reference book set', 'Books', 'rent', 150, 'Deralakatte'],
  [3, 'Study table and chair', 'Furniture', 'sell', 1500, 'Kankanady'],
  [4, 'Single bed with mattress', 'Furniture', 'sell', 2500, 'Attavar'],
  [5, 'Bookshelf', 'Furniture', 'lend', 0, 'Mannagudda'],
  [6, 'Table fan', 'Electronics', 'rent', 100, 'Konaje'],
  [7, 'Scientific calculator', 'Electronics', 'lend', 0, 'Kadri'],
  [1, 'Laptop stand and keyboard', 'Electronics', 'sell', 600, 'Surathkal'],
  [0, 'Induction cooktop', 'Kitchen', 'rent', 120, 'Kodialbail'],
  [2, 'Pressure cooker and utensils', 'Kitchen', 'sell', 500, 'Deralakatte'],
  [4, 'Electric kettle', 'Kitchen', 'lend', 0, 'Attavar'],
  [3, 'Medical lab coat (size M)', 'Other', 'sell', 200, 'Kankanady'],
  [5, 'Bicycle', 'Other', 'rent', 300, 'Mannagudda'],
].forEach(([i, title, category, mode, price, locality]) =>
  insert('resources', { owner_id: students[i].id, title, category, mode, price, locality, status: 'available' }));

// ---- enquiries: [student index, room index, message, move-in date, status] ----
[
  [0, 0, 'Is a bed available from next month? Can I visit this weekend?', '2027-01-05', 'new'],
  [2, 12, 'I need a vegetarian meal option. Is that possible?', '2027-01-10', 'new'],
  [1, 9, 'Is the WiFi good enough for online classes?', '2027-01-03', 'contacted'],
  [3, 4, 'Do you have space in a 2-sharing room?', '2027-01-08', 'new'],
  [4, 6, 'We are four students looking for a 2BHK. Is it still available?', '2027-02-01', 'new'],
].forEach(([s, r, message, move_in, status]) =>
  insert('inquiries', { listing_id: rooms[r].id, student_id: students[s].id, phone: students[s].phone, message, move_in, status }));

save();
console.log(`Added ${data.users.length} users, ${data.listings.length} listings, ${data.resources.length} resources.`);
