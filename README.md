# CampusNest – Simple Version (Phase 1)

One Python project: **Flask + SQLite**. No Node.js, no separate frontend, no database to install.

## Run it
```bash
python -m venv venv
venv\Scripts\activate           # Windows   (Mac/Linux: source venv/bin/activate)
pip install -r requirements.txt
python app.py
```
Open http://localhost:5000. Sample Mangalore data is loaded automatically on the first run.
To reset everything, stop the app and delete `campusnest.db`.

Demo logins (password `password123`): students `asha@demo.com`, `ravi@demo.com` ...; landlords `landlord1@demo.com` ...

## What it does
- **Students:** search rooms by area, rent and type; see a match score; send an enquiry to the owner; find compatible roommates; share or find books, furniture and electronics.
- **Landlords:** a separate dashboard to add rooms, mark them full, read student enquiries, and see students looking for rooms.

## Files
| File | Purpose |
|---|---|
| `app.py` | All routes, database tables, login, room scoring and roommate matching |
| `sample_data.py` | Mangalore sample data |
| `templates/` | The HTML pages |
| `static/style.css` | Styling |

## AI (`ai.py`)
Random Forest models for room recommendation, roommate compatibility, rent estimate and demand forecast; TF-IDF text search.
Datasets in `data/` are SYNTHETIC, created by `make_data.py`.

## AI Scan
YOLOX-tiny object detection (Megvii, Apache 2.0) in `models/`. Runs offline, no API key. Knows the 80 COCO object types.

Phase 2 (planned): real data collection, admin dashboard, maps.
