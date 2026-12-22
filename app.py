"""CampusNest (simple version) - Flask + SQLite.  Run:  python app.py   then open http://localhost:5000"""
import os
import sqlite3
from functools import wraps

from flask import Flask, flash, g, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash

import sample_data

app = Flask(__name__)
app.secret_key = "change-this-secret-key"
DB_FILE = os.path.join(os.path.dirname(__file__), "campusnest.db")

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
  role TEXT NOT NULL, college TEXT, phone TEXT, budget INTEGER, area TEXT,
  sleep INTEGER, cleanliness INTEGER, guests INTEGER, smoking INTEGER, looking INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS rooms (
  id INTEGER PRIMARY KEY AUTOINCREMENT, owner_id INTEGER NOT NULL, title TEXT NOT NULL, area TEXT NOT NULL,
  rent INTEGER NOT NULL, type TEXT NOT NULL, amenities TEXT, near TEXT, description TEXT, available INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT, room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL, phone TEXT, message TEXT, status TEXT DEFAULT 'new');
CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT, owner_id INTEGER NOT NULL, title TEXT NOT NULL, category TEXT,
  mode TEXT, price INTEGER DEFAULT 0, area TEXT);
"""
ROOM_TYPES = ["PG", "Shared room", "Private room", "1BHK", "2BHK"]
CATEGORIES = ["Books", "Furniture", "Electronics", "Kitchen", "Other"]


# ---------------- database helpers ----------------
def db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_FILE)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db


@app.teardown_appcontext
def close_db(_):
    conn = g.pop("db", None)
    if conn:
        conn.close()


def query(sql, args=()):
    return db().execute(sql, args).fetchall()


def run(sql, args=()):
    conn = db()
    cur = conn.execute(sql, args)
    conn.commit()
    return cur.lastrowid


def init_db():
    conn = sqlite3.connect(DB_FILE)
    conn.executescript(SCHEMA)
    if not conn.execute("SELECT 1 FROM users").fetchone():
        sample_data.load(conn, generate_password_hash("password123"))
    conn.close()


# ---------------- login handling ----------------
@app.before_request
def load_user():
    uid = session.get("uid")
    rows = query("SELECT * FROM users WHERE id=?", (uid,)) if uid else []
    g.user = rows[0] if rows else None


def login_required(role=None):
    def decorator(view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            if not g.user:
                return redirect(url_for("login"))
            if role and g.user["role"] != role:
                flash(f"That page is only for {role} accounts.")
                return redirect(url_for("home"))
            return view(*args, **kwargs)
        return wrapper
    return decorator


def number(text):
    text = (text or "").strip()
    return int(text) if text.isdigit() else None


@app.route("/")
def home():
    if not g.user:
        return redirect(url_for("login"))
    return redirect(url_for("host" if g.user["role"] == "landlord" else "housing"))


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        f = request.form
        email = f.get("email", "").strip().lower()
        if not f.get("name") or not email or len(f.get("password", "")) < 6:
            flash("Enter your name, email and a password of at least 6 characters.")
        elif query("SELECT 1 FROM users WHERE email=?", (email,)):
            flash("This email is already registered. Try signing in.")
        else:
            role = "landlord" if f.get("role") == "landlord" else "student"
            session["uid"] = run("INSERT INTO users(name,email,password,role,college,phone) VALUES(?,?,?,?,?,?)",
                                 (f["name"], email, generate_password_hash(f["password"]), role,
                                  f.get("college") or None, f.get("phone") or None))
            return redirect(url_for("home"))
    return render_template("register.html")


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        rows = query("SELECT * FROM users WHERE email=?", (request.form.get("email", "").strip().lower(),))
        if rows and check_password_hash(rows[0]["password"], request.form.get("password", "")):
            session["uid"] = rows[0]["id"]
            return redirect(url_for("home"))
        flash("Email or password is incorrect.")
    return render_template("login.html")


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


# ---------------- matching logic ----------------
def room_score(user, room):
    """Match score out of 100: budget fit (60) + area match (40). None if the student has not set a budget/area."""
    budget = user["budget"]
    if not budget and not user["area"]:
        return None
    if not budget:
        fit = 30
    elif room["rent"] <= budget:
        fit = 60 - 10 * (budget - room["rent"]) / budget
    else:
        fit = max(0, 60 - 100 * (room["rent"] - budget) / budget)
    area = 40 if user["area"] and user["area"].lower() in room["area"].lower() else 0
    return int(fit + area + 0.5)


def similarity(a, b, value_range):
    return 0.5 if a is None or b is None else 1 - abs(a - b) / value_range


def compatibility(a, b):
    """Roommate score out of 100: cleanliness 35, sleep 25, guests 20, smoking 20."""
    smoking = 0.5 if a["smoking"] is None or b["smoking"] is None else float(a["smoking"] == b["smoking"])
    return int(35 * similarity(a["cleanliness"], b["cleanliness"], 4) + 25 * similarity(a["sleep"], b["sleep"], 2)
               + 20 * similarity(a["guests"], b["guests"], 4) + 20 * smoking + 0.5)


# ---------------- student pages ----------------
@app.route("/housing")
@login_required("student")
def housing():
    f = {k: request.args.get(k, "").strip() for k in ("area", "max", "type")}
    sql = ("SELECT r.*, u.name AS owner_name, u.phone AS owner_phone FROM rooms r "
           "JOIN users u ON u.id = r.owner_id WHERE r.available = 1")
    args = []
    if f["area"]:
        sql += " AND r.area LIKE ?"; args.append(f"%{f['area']}%")
    if number(f["max"]):
        sql += " AND r.rent <= ?"; args.append(number(f["max"]))
    if f["type"]:
        sql += " AND r.type = ?"; args.append(f["type"])
    rooms = [dict(r) for r in query(sql + " ORDER BY r.id DESC", args)]
    for r in rooms:
        r["match"] = room_score(g.user, r)
    rooms.sort(key=lambda r: (r["match"] is not None, r["match"] or 0), reverse=True)  # best match first
    return render_template("housing.html", rooms=rooms, f=f, types=ROOM_TYPES)


@app.route("/enquire/<int:room_id>", methods=["POST"])
@login_required("student")
def enquire(room_id):
    phone, message = request.form.get("phone", "").strip(), request.form.get("message", "").strip()
    if not query("SELECT 1 FROM rooms WHERE id=?", (room_id,)):
        flash("That room is no longer listed.")
    elif not phone or not message:
        flash("Please add your phone number and a message.")
    elif query("SELECT 1 FROM enquiries WHERE room_id=? AND student_id=? AND status<>'closed'", (room_id, g.user["id"])):
        flash("You already sent an enquiry for this room.")
    else:
        run("INSERT INTO enquiries(room_id,student_id,phone,message) VALUES(?,?,?,?)", (room_id, g.user["id"], phone, message))
        flash("Enquiry sent. The owner will call you on the number you gave.")
    return redirect(url_for("housing"))


@app.route("/enquiries")
@login_required("student")
def my_enquiries():
    rows = query("SELECT e.*, r.title, r.area, r.rent, u.name AS owner_name, u.phone AS owner_phone FROM enquiries e "
                 "JOIN rooms r ON r.id = e.room_id JOIN users u ON u.id = r.owner_id "
                 "WHERE e.student_id=? ORDER BY e.id DESC", (g.user["id"],))
    return render_template("enquiries.html", rows=rows)


@app.route("/roommates")
@login_required("student")
def roommates():
    if g.user["cleanliness"] is None:
        return render_template("roommates.html", people=None)
    others = query("SELECT * FROM users WHERE role='student' AND id<>? AND cleanliness IS NOT NULL", (g.user["id"],))
    people = sorted(({**dict(o), "score": compatibility(g.user, o)} for o in others), key=lambda p: -p["score"])
    return render_template("roommates.html", people=people)


@app.route("/resources")
@login_required("student")
def resources():
    category = request.args.get("category", "")
    sql, args = "SELECT i.*, u.name AS owner_name, u.phone AS owner_phone FROM items i JOIN users u ON u.id = i.owner_id", []
    if category:
        sql += " WHERE i.category = ?"; args.append(category)
    return render_template("resources.html", items=query(sql + " ORDER BY i.id DESC", args), cats=CATEGORIES, category=category)


@app.route("/resources/add", methods=["POST"])
@login_required("student")
def add_item():
    f = request.form
    if not f.get("title") or f.get("category") not in CATEGORIES or f.get("mode") not in ("lend", "rent", "sell"):
        flash("Please fill in the item name, category and what you want to do with it.")
    else:
        price = 0 if f["mode"] == "lend" else (number(f.get("price")) or 0)
        run("INSERT INTO items(owner_id,title,category,mode,price,area) VALUES(?,?,?,?,?,?)",
            (g.user["id"], f["title"], f["category"], f["mode"], price, f.get("area") or None))
        flash("Item listed.")
    return redirect(url_for("resources"))


@app.route("/resources/<int:item_id>/delete", methods=["POST"])
@login_required("student")
def delete_item(item_id):
    run("DELETE FROM items WHERE id=? AND owner_id=?", (item_id, g.user["id"]))
    return redirect(url_for("resources"))


@app.route("/profile", methods=["GET", "POST"])
@login_required()
def profile():
    if request.method == "POST":
        f = request.form
        if g.user["role"] == "landlord":
            run("UPDATE users SET name=?, phone=? WHERE id=?", (f.get("name") or g.user["name"], f.get("phone") or None, g.user["id"]))
        else:
            run("UPDATE users SET name=?,college=?,phone=?,budget=?,area=?,sleep=?,cleanliness=?,guests=?,smoking=?,looking=? WHERE id=?",
                (f.get("name") or g.user["name"], f.get("college") or None, f.get("phone") or None, number(f.get("budget")),
                 f.get("area") or None, number(f.get("sleep")), number(f.get("cleanliness")), number(f.get("guests")),
                 number(f.get("smoking")), 1 if f.get("looking") else 0, g.user["id"]))
        flash("Profile saved.")
        return redirect(url_for("profile"))
    return render_template("profile.html")


# ---------------- landlord dashboard ----------------
@app.route("/host")
@login_required("landlord")
def host():
    uid = g.user["id"]
    rooms = query("SELECT r.*, (SELECT COUNT(*) FROM enquiries e WHERE e.room_id = r.id) AS n FROM rooms r "
                  "WHERE owner_id=? ORDER BY id DESC", (uid,))
    enquiries = query("SELECT e.*, s.name AS student, s.college, r.title FROM enquiries e JOIN rooms r ON r.id = e.room_id "
                      "JOIN users s ON s.id = e.student_id WHERE r.owner_id=? ORDER BY e.id DESC", (uid,))
    live = [r for r in rooms if r["available"]]
    students = []
    for s in query("SELECT * FROM users WHERE role='student' AND looking=1 AND (budget IS NOT NULL OR area IS NOT NULL)"):
        fits = sum(1 for r in live if (not s["budget"] or r["rent"] <= s["budget"] * 1.1)
                   and (not s["area"] or s["area"].lower() in r["area"].lower()))
        students.append({**dict(s), "fits": fits})
    students.sort(key=lambda s: -s["fits"])
    return render_template("host.html", rooms=rooms, enquiries=enquiries, students=students, live=len(live),
                           new=sum(1 for e in enquiries if e["status"] == "new"), types=ROOM_TYPES)


@app.route("/host/add", methods=["POST"])
@login_required("landlord")
def host_add():
    f = request.form
    if not f.get("title") or not f.get("area") or not number(f.get("rent")) or f.get("type") not in ROOM_TYPES:
        flash("Title, area, rent and type are required.")
    else:
        run("INSERT INTO rooms(owner_id,title,area,rent,type,amenities,near,description) VALUES(?,?,?,?,?,?,?,?)",
            (g.user["id"], f["title"], f["area"], number(f["rent"]), f["type"], f.get("amenities") or None,
             f.get("near") or None, f.get("description") or None))
        flash("Room published.")
    return redirect(url_for("host"))


@app.route("/host/room/<int:room_id>/<action>", methods=["POST"])
@login_required("landlord")
def host_room(room_id, action):
    if action == "toggle":
        run("UPDATE rooms SET available = 1 - available WHERE id=? AND owner_id=?", (room_id, g.user["id"]))
    elif action == "delete":
        run("DELETE FROM rooms WHERE id=? AND owner_id=?", (room_id, g.user["id"]))
    return redirect(url_for("host"))


@app.route("/host/enquiry/<int:enquiry_id>/<status>", methods=["POST"])
@login_required("landlord")
def host_enquiry(enquiry_id, status):
    if status in ("contacted", "closed"):
        run("UPDATE enquiries SET status=? WHERE id=? AND room_id IN (SELECT id FROM rooms WHERE owner_id=?)",
            (status, enquiry_id, g.user["id"]))
    return redirect(url_for("host"))


init_db()
if __name__ == "__main__":
    app.run(debug=True, port=5000)
