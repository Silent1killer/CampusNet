# CampusNest – Phase 1 (Core Platform)

**Phase 1 scope:** User Management (JWT, roles) · Housing Management (listings, filters, rule-based recommendations) · Roommate Matching (compatibility score) · Resource Sharing (lend / rent / sell + requests).
**Phase 2 (planned):** Supply-Demand Analytics · Demand Forecasting (Python + Scikit-learn) · Admin Dashboard · Leaflet maps · PostgreSQL migration (`database/schema.sql`) · mobile/payments.

## Run it (needs only Node.js 18+; no database install)
Open two terminals in this folder.

Terminal 1 – backend:
```bash
cd server
npm install
npm run seed     # optional: adds sample Mangalore data (password: password123)
npm start        # API on http://localhost:5000
```
Terminal 2 – frontend:
```bash
cd client
npm install
npm run dev      # open http://localhost:5173
```
All data is stored in `server/data.json`. Delete that file to reset everything.

Demo logins after seeding (password `password123`): landlords `landlord1@demo.com` to `landlord3@demo.com`; students `asha@demo.com`, `ravi@demo.com`, `fathima@demo.com`, `joel@demo.com`, `sneha@demo.com`, `karthik@demo.com`, `divya@demo.com`, `imran@demo.com`.

## Roles
- **Student:** Housing (with Contact owner / enquiry form), Roommates, Resources, My enquiries, Profile. Students can opt in to be visible to landlords in Profile.
- **Landlord:** separate Host dashboard with Overview, My rooms (add, mark full, delete), Enquiries from students, Students looking for rooms (matched to the landlord's rooms), and Your details.
