"""All AI models (scikit-learn), trained at startup on the CSV files in data/ (synthetic data)."""
import os
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, mean_absolute_error
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import train_test_split

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
read = lambda n: pd.read_csv(os.path.join(HERE, n))
METRICS = {}


def train(name, X, y, model, score):
    a, b, c, d = train_test_split(X, y, test_size=0.2, random_state=1)
    METRICS[name] = round(float(score(d, model.fit(a, c).predict(b))), 3)
    return model


forest = lambda cls: cls(n_estimators=60, min_samples_leaf=8, random_state=1)
rents = read("rents.csv")
rent_X = pd.get_dummies(rents.drop(columns="rent"))
rent_model = train("rent MAE", rent_X, rents.rent, forest(RandomForestRegressor), mean_absolute_error)
inter = read("interactions.csv")
match_model = train("recommendation accuracy", inter[["rent_budget_ratio", "area_match"]], inter.enquired,
                    forest(RandomForestClassifier), accuracy_score)
mates = read("roommates.csv")
mate_model = train("roommate MAE", mates.drop(columns="rating"), mates.rating, forest(RandomForestRegressor), mean_absolute_error)
demand = read("demand.csv")
demand_X = pd.get_dummies(demand[["area", "t", "month"]], columns=["area", "month"])
demand_model = train("demand MAE", demand_X, demand.enquiries, forest(RandomForestRegressor), mean_absolute_error)


def room_scores(user, rooms):
    """Predicted chance (%) that a student enquires about each room."""
    if not rooms or not user["budget"]:
        return [None] * len(rooms)
    X = pd.DataFrame([(r["rent"] / user["budget"], int(bool(user["area"]) and user["area"].lower() in r["area"].lower()))
                      for r in rooms], columns=["rent_budget_ratio", "area_match"])
    return [int(round(p * 100)) for p in match_model.predict_proba(X)[:, 1]]


def compatibility(a, b):
    gap = lambda k, d: d if a[k] is None or b[k] is None else abs(a[k] - b[k])
    X = pd.DataFrame([[gap("cleanliness", 2), gap("sleep", 1), gap("guests", 2), gap("smoking", 0)]],
                     columns=["clean_diff", "sleep_diff", "guest_diff", "smoke_diff"])
    return int(round(mate_model.predict(X)[0]))


def estimate_rent(room):
    am = (room["amenities"] or "").lower().split(",")
    row = {w: int(any(x.strip().startswith(w) for x in am)) for w in ("wifi", "ac", "food", "parking")}
    row[f"area_{room['area'].strip().title()}"] = 1
    row[f"type_{room['type']}"] = 1
    return int(round(rent_model.predict(pd.DataFrame([row]).reindex(columns=rent_X.columns, fill_value=0))[0], -2))


def forecast(month):
    """Top 5 areas by predicted enquiries for the given calendar month."""
    areas = sorted(demand.area.unique())
    X = pd.DataFrame([{"t": 36, f"area_{a}": 1, f"month_{month}": 1} for a in areas]).reindex(columns=demand_X.columns, fill_value=0)
    return sorted(zip(areas, demand_model.predict(X).round().astype(int).tolist()), key=lambda x: -x[1])[:5]


def text_scores(wish, rooms):
    if not rooms:
        return []
    vec = TfidfVectorizer(stop_words="english", sublinear_tf=True)
    docs = vec.fit_transform(" ".join(str(r[k] or "") for k in ("title", "area", "type", "amenities", "near", "description")) for r in rooms)
    return cosine_similarity(vec.transform([wish]), docs)[0].tolist()
