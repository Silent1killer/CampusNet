"""Creates SYNTHETIC training data (not real market data). Run: python make_data.py"""
import numpy as np, pandas as pd
r = np.random.default_rng(42)
AREAS = {"Kodialbail":1.1,"Hampankatta":1.15,"Lalbagh":1.2,"Kankanady":1.05,"Attavar":1.1,"Mannagudda":0.9,"Bejai":1.0,
         "Surathkal":0.9,"Konaje":0.85,"Deralakatte":0.95,"Pandeshwar":1.1,"Ullal":0.8,"Kadri":1.05,"Jeppu":1.0,"Kottara":0.95,"Bondel":1.0}
BASE = {"Shared room":3800,"PG":6000,"Private room":7800,"1BHK":10500,"2BHK":15500}
rows = []
for _ in range(1500):
    a, t = r.choice(list(AREAS)), r.choice(list(BASE)); w, ac, food, park = r.integers(0, 2, 4)
    rent = (BASE[t]*AREAS[a] + 300*w + 1100*ac + 700*food + 300*park) * r.normal(1, .08)
    rows.append((a, t, w, ac, food, park, round(rent, -2)))
pd.DataFrame(rows, columns="area type wifi ac food parking rent".split()).to_csv("data/rents.csv", index=False)
n = 3000
ratio, area = r.uniform(.4, 1.8, n), r.integers(0, 2, n)
p = 1/(1+np.exp(-(7*(1.08-ratio) + 2.5*area - 1.2)))
pd.DataFrame({"rent_budget_ratio": ratio.round(3), "area_match": area, "enquired": r.binomial(1, p)}).to_csv("data/interactions.csv", index=False)
d = pd.DataFrame({"clean_diff": r.integers(0,5,n), "sleep_diff": r.integers(0,3,n), "guest_diff": r.integers(0,5,n), "smoke_diff": r.integers(0,2,n)})
d["rating"] = (100 - 8*d.clean_diff - 11*d.sleep_diff - 4.5*d.guest_diff - 20*d.smoke_diff + r.normal(0,6,n)).clip(0,100).round()
d.to_csv("data/roommates.csv", index=False)
rows = []
for a, f in AREAS.items():
    for m in range(36):
        season = 1.8 if m % 12 in (5, 6) else 1.0
        rows.append((a, m, m % 12 + 1, int(r.poisson(20*f*season*(1+.008*m)))))
pd.DataFrame(rows, columns="area t month enquiries".split()).to_csv("data/demand.csv", index=False)
