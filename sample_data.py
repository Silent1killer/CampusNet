"""Sample Mangalore data, loaded automatically the first time the app runs. Demo password: password123"""

STUDENTS = [  # name, email, college, budget, area, sleep(1-3), cleanliness(1-5), guests(1-5), smoking
    ("Asha Rao", "asha@demo.com", "St Aloysius College", 6000, "Kodialbail", 2, 4, 2, 0),
    ("Ravi Kumar", "ravi@demo.com", "NITK Surathkal", 7000, "Surathkal", 3, 3, 4, 0),
    ("Fathima Noor", "fathima@demo.com", "Yenepoya University", 5500, "Deralakatte", 1, 5, 1, 0),
    ("Joel Pinto", "joel@demo.com", "Father Muller Medical College", 8000, "Kankanady", 2, 3, 3, 0),
    ("Sneha Bhat", "sneha@demo.com", "KMC Mangalore", 9000, "Attavar", 1, 4, 2, 0),
    ("Karthik Naik", "karthik@demo.com", "Srinivas Institute of Technology", 5000, "Mannagudda", 3, 2, 5, 1),
    ("Divya Shenoy", "divya@demo.com", "Mangalore University", 4500, "Konaje", 2, 4, 2, 0),
    ("Imran Khan", "imran@demo.com", "SDM Law College", 6500, "Kadri", 2, 3, 3, 0),
]

ROOMS = [  # owner(0-2), title, area, rent, type, amenities, near, description
    (0, "Boys PG with home-cooked meals", "Kodialbail", 6500, "PG", "WiFi, Food included, Laundry", "St Aloysius College (10 min walk)", "Twin-sharing rooms, 3 meals a day, weekly cleaning."),
    (0, "Girls PG, safe and quiet", "Kodialbail", 7000, "PG", "WiFi, Food included, Power backup", "Hampankatta bus stand", "CCTV, warden on site, gate closes at 9:30 pm."),
    (0, "Single room near Hampankatta", "Hampankatta", 8500, "Private room", "WiFi, AC, Study desk", "Mangalore Central Railway Station", "Attached bathroom, 2nd floor, quiet lane."),
    (0, "1BHK flat in the city centre", "Lalbagh", 12500, "1BHK", "Parking, Power backup", "Lalbagh circle", "Semi-furnished, good for two sharing students."),
    (1, "Shared room for medical students", "Kankanady", 4500, "Shared room", "WiFi, Study desk, Laundry", "Father Muller Medical College (5 min)", "Three-sharing, 24-hour water, mess nearby."),
    (1, "AC twin-sharing PG", "Kankanady", 7500, "PG", "AC, WiFi, Food included", "Kankanady market", "Air-conditioned rooms, breakfast and dinner included."),
    (1, "2BHK for four students", "Attavar", 18000, "2BHK", "Parking, Power backup, AC", "KMC Mangalore (8 min walk)", "Fully furnished, split rent to about 4,500 each."),
    (1, "Budget shared room", "Mannagudda", 3500, "Shared room", "WiFi", "Srinivas Institute bus route", "Four-sharing, basic but clean. Ideal for first years."),
    (1, "PG with study hall", "Bejai", 6000, "PG", "WiFi, Study desk, Food included", "Bejai church road", "Common study hall open till 11 pm."),
    (2, "Hostel-style PG near NITK", "Surathkal", 5500, "PG", "WiFi, Food included, Study desk", "NITK Surathkal (walkable)", "Popular with engineering students, fast WiFi."),
    (2, "Shared flat for 3 students", "Surathkal", 4000, "Shared room", "WiFi, Parking", "Surathkal beach road", "Independent flat, cook available on request."),
    (2, "1BHK near Mangalore University", "Konaje", 8000, "1BHK", "Parking, Power backup", "Mangalore University gate", "Unfurnished, ground floor, plenty of space."),
    (2, "Girls PG near Yenepoya", "Deralakatte", 5500, "PG", "WiFi, Food included, Laundry", "Yenepoya University (5 min)", "Hot water, security guard, veg and non-veg meals."),
    (2, "Single room with attached bath", "Deralakatte", 7000, "Private room", "WiFi, AC", "Yenepoya University", "Newly built, separate entrance."),
    (0, "Furnished 1BHK near Pandeshwar", "Pandeshwar", 11000, "1BHK", "Parking, AC, WiFi", "Pandeshwar bus stop", "Fully furnished with fridge and washing machine."),
    (1, "Shared room, beach side", "Ullal", 3800, "Shared room", "WiFi", "Ullal beach", "Breezy, quiet area, bus every 10 minutes to the city."),
    (2, "PG near Kadri park", "Kadri", 6200, "PG", "WiFi, Food included, Study desk", "Kadri temple road", "Shared bathrooms, 3 meals, silent study hours."),
    (0, "Two-room flat in Jeppu", "Jeppu", 14000, "2BHK", "Parking, Power backup", "Jeppu market", "Near Kankanady and the city centre, good for 3 sharing."),
    (1, "Room near Kottara Chowki", "Kottara", 5000, "Shared room", "WiFi, Laundry", "A.J. Institute (10 min)", "Two-sharing, home-style food available nearby."),
    (2, "Premium single room in Bondel", "Bondel", 9500, "Private room", "AC, WiFi, Parking, Power backup", "Bondel junction", "Fully furnished, good for working students and interns."),
]

ITEMS = [  # student index, title, category, mode, price, area
    (0, "Engineering Mathematics textbook", "Books", "lend", 0, "Kodialbail"),
    (1, "Data Structures notes and textbook", "Books", "sell", 250, "Surathkal"),
    (2, "Anatomy reference book set", "Books", "rent", 150, "Deralakatte"),
    (3, "Study table and chair", "Furniture", "sell", 1500, "Kankanady"),
    (4, "Single bed with mattress", "Furniture", "sell", 2500, "Attavar"),
    (5, "Bookshelf", "Furniture", "lend", 0, "Mannagudda"),
    (6, "Table fan", "Electronics", "rent", 100, "Konaje"),
    (7, "Scientific calculator", "Electronics", "lend", 0, "Kadri"),
    (1, "Laptop stand and keyboard", "Electronics", "sell", 600, "Surathkal"),
    (0, "Induction cooktop", "Kitchen", "rent", 120, "Kodialbail"),
    (2, "Pressure cooker and utensils", "Kitchen", "sell", 500, "Deralakatte"),
    (4, "Electric kettle", "Kitchen", "lend", 0, "Attavar"),
    (3, "Medical lab coat (size M)", "Other", "sell", 200, "Kankanady"),
    (5, "Bicycle", "Other", "rent", 300, "Mannagudda"),
]

ENQUIRIES = [  # student index, room index, message, status
    (0, 0, "Is a bed available from next month? Can I visit this weekend?", "new"),
    (2, 12, "I need a vegetarian meal option. Is that possible?", "new"),
    (1, 9, "Is the WiFi good enough for online classes?", "contacted"),
    (3, 4, "Do you have space in a 2-sharing room?", "new"),
    (4, 6, "We are four students looking for a 2BHK. Is it still available?", "new"),
]


def load(conn, pw):
    def add(sql, args):
        return conn.execute(sql, args).lastrowid
    owners = [add("INSERT INTO users(name,email,password,role,phone) VALUES(?,?,?,?,?)",
                  (n, e, pw, "landlord", p)) for n, e, p in
              [("Mr. Shetty", "landlord1@demo.com", "9845012301"), ("Mrs. D'Souza", "landlord2@demo.com", "9845012302"),
               ("Mr. Hegde", "landlord3@demo.com", "9845012303")]]
    students = [add("INSERT INTO users(name,email,password,role,college,phone,budget,area,sleep,cleanliness,guests,smoking,looking) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,1)",
                    (n, e, pw, "student", c, f"98860{10000 + i * 1111}", b, a, sl, cl, g, sm))
                for i, (n, e, c, b, a, sl, cl, g, sm) in enumerate(STUDENTS)]
    rooms = [add("INSERT INTO rooms(owner_id,title,area,rent,type,amenities,near,description) VALUES(?,?,?,?,?,?,?,?)",
                 (owners[o], *rest)) for o, *rest in ROOMS]
    for s, *rest in ITEMS:
        add("INSERT INTO items(owner_id,title,category,mode,price,area) VALUES(?,?,?,?,?,?)", (students[s], *rest))
    for s, r, msg, st in ENQUIRIES:
        add("INSERT INTO enquiries(room_id,student_id,phone,message,status) VALUES(?,?,?,?,?)",
            (rooms[r], students[s], f"98860{10000 + s * 1111}", msg, st))
    conn.commit()
