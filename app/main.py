import hashlib
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Optional
from urllib.parse import quote

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import scrappa

WEB = Path(__file__).parent.parent / "web"

DB_FILE = os.environ.get("QAYYEM_DB", "qayyem.db")

CITIES = {
    "cairo": ("القاهرة", "Cairo", 30.0444, 31.2357),
    "giza": ("الجيزة", "Giza", 30.0131, 31.2089),
    "alexandria": ("الإسكندرية", "Alexandria", 31.2001, 29.9187),
    "mansoura": ("المنصورة", "Mansoura", 31.0409, 31.3785),
    "tanta": ("طنطا", "Tanta", 30.7865, 31.0004),
    "zagazig": ("الزقازيق", "Zagazig", 30.5877, 31.502),
    "damietta": ("دمياط", "Damietta", 31.4165, 31.8133),
    "portsaid": ("بورسعيد", "Port Said", 31.2653, 32.3019),
    "ismailia": ("الإسماعيلية", "Ismailia", 30.5965, 32.2715),
    "suez": ("السويس", "Suez", 29.9668, 32.5498),
    "hurghada": ("الغردقة", "Hurghada", 27.2579, 33.8116),
    "sharm": ("شرم الشيخ", "Sharm El Sheikh", 27.9158, 34.33),
    "luxor": ("الأقصر", "Luxor", 25.6872, 32.6396),
    "aswan": ("أسوان", "Aswan", 24.0889, 32.8998),
    "assiut": ("أسيوط", "Assiut", 27.1809, 31.1837),
    "fayoum": ("الفيوم", "Fayoum", 29.3084, 30.8428),
    "minya": ("المنيا", "Minya", 28.1099, 30.7503),
    "shebin": ("شبين الكوم", "Shebin El Kom", 30.5594, 31.0119),
    "banha": ("بنها", "Banha", 30.4659, 31.1848),
    "kafr": ("كفر الشيخ", "Kafr El Sheikh", 31.1107, 30.9388),
}

TAGS = ["هادي", "عائلي", "مناسب للمذاكرة", "أسعار اقتصادية", "قعدة خارجية", "مفتوح متأخر"]

CAFE_WORDS = ("cafe", "coffee", "bakery", "dessert", "ice cream", "juice",
              "كافيه", "كافي", "كوفي", "مقهى", "حلويات", "مخبز", "كافيهات")
FOOD_WORDS = ("restaurant", "food", "meal", "burger", "pizza", "grill", "seafood", "chicken",
              "koshary", "shawarma", "sandwich", "sushi", "steak", "breakfast", "bistro", "buffet",
              "مطعم", "مطاعم", "كافيه", "مقهى", "كشري", "مشويات", "سمك", "فراخ", "شاورما", "ساندوتش",
              "فول", "فلافل", "بيتزا", "برجر", "وجبات", "أكل")

TRIED = set() # nsauv search 3hsan credit

SCHEMA = """
CREATE TABLE IF NOT EXISTS user (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    city TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS place (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    city TEXT NOT NULL,
    address TEXT,
    maps_url TEXT,
    image TEXT,
    rating REAL DEFAULT 0,
    google_reviews INTEGER NOT NULL DEFAULT 0,
    added_by INTEGER REFERENCES user(id)
);

CREATE TABLE IF NOT EXISTS review (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES user(id),
    place_id INTEGER NOT NULL REFERENCES place(id),
    stars INTEGER NOT NULL,
    comment TEXT
);

CREATE TABLE IF NOT EXISTS tag (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS place_tag (
    place_id INTEGER NOT NULL REFERENCES place(id),
    tag_id INTEGER NOT NULL REFERENCES tag(id),
    PRIMARY KEY (place_id, tag_id)
);

CREATE TABLE IF NOT EXISTS notification (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES user(id),
    place_id INTEGER REFERENCES place(id),
    message TEXT,
    is_read INTEGER NOT NULL DEFAULT 0
);
"""


@contextmanager 
def db():
    connect_to_db = con = sqlite3.connect(DB_FILE)
    con.row_factory = sqlite3.Row
    try:
        yield con
    finally:
        con.close()


def init_db():
    with db() as con:
        con.executescript(SCHEMA)
        for name in TAGS:
            con.execute("INSERT OR IGNORE INTO tag(name) VALUES(?)", (name,))

        columns = [row["name"] for row in con.execute("PRAGMA table_info(place)").fetchall()]
        if "google_reviews" not in columns:
            con.execute("ALTER TABLE place ADD COLUMN google_reviews INTEGER NOT NULL DEFAULT 0")
        con.commit()
    print("ملف الداتابيز:", os.path.abspath(DB_FILE))


def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()


def current_user(authorization: Optional[str] = Header(None)):
    if not authorization:
        return None
    token = authorization.replace("Bearer ", "").strip()
    if not token.isdigit():
        return None
    with db() as con:
        row = con.execute("SELECT * FROM user WHERE id=?", (int(token),)).fetchone()
    if row is None:
        return None
    return dict(row)


def login_required(user=Depends(current_user)):
    if user is None:
        raise HTTPException(401, "لازم تسجل دخول الأول")
    return user


def place_dict(con, row): # 3shan convert db L json 
    count = con.execute("SELECT COUNT(*) FROM review WHERE place_id=?", (row["id"],)).fetchone()[0]
    tag_rows = con.execute(
        "SELECT tag.name FROM tag JOIN place_tag ON place_tag.tag_id = tag.id WHERE place_tag.place_id=?",
        (row["id"],),
    ).fetchall()
    type_ar = "كافيه" if row["type"] == "cafe" else "مطعم"
    if row["city"] in CITIES:
        city_ar = CITIES[row["city"]][0]
    else:
        city_ar = row["city"]
    return {
        "id": row["id"],
        "name": row["name"],
        "type": row["type"],
        "type_ar": type_ar,
        "city": row["city"],
        "city_ar": city_ar,
        "address": row["address"] or "",
        "maps_url": row["maps_url"] or "",
        "image": row["image"] or "",
        "rating": round(row["rating"] or 0, 1),
        "reviews": count,
        "google_reviews": row["google_reviews"] or 0,
        "tags": [t["name"] for t in tag_rows],
    }

#BODY FASTAPI 
class Signup(BaseModel):
    username: str
    password: str
    city: str


class Login(BaseModel):
    username: str
    password: str


class PasswordChange(BaseModel):
    old: str
    new: str


class PlaceIn(BaseModel):
    name: str
    type: str
    city: str
    address: str = ""
    maps_url: str = ""
    image: str = ""
    tags: list[str] = []


class ReviewIn(BaseModel):
    stars: int
    comment: str = ""


app = FastAPI(title="Qayyem")
init_db()


@app.post("/api/signup")
def signup(data: Signup):
    if data.city not in CITIES:
        raise HTTPException(400, "المدينة مش معروفة")
    with db() as con:
        old = con.execute("SELECT id FROM user WHERE username=?", (data.username,)).fetchone()
        if old is not None:
            raise HTTPException(409, "الاسم ده متاخد بالفعل، جرّب اسم تاني أو سجّل دخول")
        cursor = con.execute(
            "INSERT INTO user(username, password, city) VALUES(?, ?, ?)",
            (data.username, hash_password(data.password), data.city),
        )
        con.commit()
        new_id = cursor.lastrowid
    return {"token": str(new_id), "user": {"id": new_id, "username": data.username, "city": data.city}}


@app.post("/api/login")
def login(data: Login):
    with db() as con:
        row = con.execute("SELECT * FROM user WHERE username=?", (data.username,)).fetchone()
    if row is None or row["password"] != hash_password(data.password):
        raise HTTPException(401, "الاسم أو الباسورد غلط")
    return {"token": str(row["id"]), "user": {"id": row["id"], "username": row["username"], "city": row["city"]}}


@app.post("/api/change-password")
def change_password(data: PasswordChange, user=Depends(login_required)):
    if user["password"] != hash_password(data.old):
        raise HTTPException(400, "الباسورد القديم غلط")
    with db() as con:
        con.execute("UPDATE user SET password=? WHERE id=?", (hash_password(data.new), user["id"]))
        con.commit()
    return {"ok": True}


@app.get("/api/me")
def me(user=Depends(login_required)):
    return {"id": user["id"], "username": user["username"], "city": user["city"]}


def guess_type(q):
    text = q.lower()
    if any(word in text for word in CAFE_WORDS):
        return "cafe"
    if any(word in text for word in FOOD_WORDS):
        return "restaurant"
    return ""


def find_places(con, q, city, type, tag):
    sql = "SELECT * FROM place WHERE 1=1"
    args = []
    if q:
        sql += " AND (name LIKE ? OR address LIKE ?)"
        args.append("%" + q + "%")
        args.append("%" + q + "%")
    if city:
        sql += " AND city = ?"
        args.append(city)
    if type:
        sql += " AND type = ?"
        args.append(type)
    if tag:
        sql += " AND id IN (SELECT place_id FROM place_tag JOIN tag ON tag.id = place_tag.tag_id WHERE tag.name = ?)"
        args.append(tag)
    sql += " ORDER BY rating DESC, id DESC"
    rows = con.execute(sql, args).fetchall()
    return [place_dict(con, row) for row in rows]


def search_places(con, q, city, type, tag):
    items = find_places(con, q, city, type, tag)
    if len(items) == 0 and q != "" and type == "":
        kind = guess_type(q)
        if kind != "":
            items = find_places(con, "", city, kind, tag)
    return items


def google_places(con, q, city):
    arabic, english, lat, lon = CITIES[city]

    is_arabic = False
    for letter in q:
        if "\u0600" <= letter <= "\u06FF":
            is_arabic = True
    if is_arabic:
        query = q + " " + arabic
    else:
        query = q + " in " + english + " Egypt"

    items = scrappa.call("simple-search", query=query, limit=20)
    saved = 0
    for item in items:
        name = item.get("name") or ""
        place_lat = item.get("latitude")
        place_lon = item.get("longitude")
        if not name or place_lat is None or place_lon is None:
            continue

        if (item.get("country_code") or "EG").upper() != "EG":
            continue
        if abs(place_lat - lat) > 0.4 or abs(place_lon - lon) > 0.45:
            continue

        category = " ".join(item.get("subtypes") or []).lower()
        if "restaurant" in category or "مطعم" in category:
            kind = "restaurant"
        elif any(word in category for word in CAFE_WORDS):
            kind = "cafe"
        elif any(word in category for word in FOOD_WORDS):
            kind = "restaurant"
        else:
            continue

        photo = ""
        for picture in item.get("photos_sample") or []:
            url = picture.get("photo_url") or ""
            if url.startswith("https://") and "/grass-cs/" in url:
                photo = url.split("=")[0] + "=w800-h520-k-no"
                break
        if not photo:
            continue

        old_place = con.execute(
            "SELECT id, google_reviews FROM place WHERE name=? AND city=?", (name, city)
        ).fetchone()
        if old_place is not None:
            if (old_place["google_reviews"] or 0) == 0 and item.get("review_count"):
                con.execute(
                    "UPDATE place SET google_reviews=? WHERE id=?",
                    (int(item["review_count"]), old_place["id"]),
                )
            continue

        address = item.get("full_address") or arabic
        maps_url = "https://www.google.com/maps/search/?api=1&query=" + quote(name + " " + address)
        if item.get("place_id"):
            maps_url += "&query_place_id=" + quote(item["place_id"])
        cursor = con.execute(
            "INSERT INTO place(name, type, city, address, maps_url, image, rating, google_reviews, added_by)"
            " VALUES(?,?,?,?,?,?,?,?,NULL)",
            (name, kind, city, address, maps_url, photo, float(item.get("rating") or 0),
             int(item.get("review_count") or 0)),
        )
        place_id = cursor.lastrowid

        tags = []
        attributes = str(item.get("attributes") or "").lower() + " " + category
        if "outdoor" in attributes:
            tags.append("قعدة خارجية")
        if "family" in attributes:
            tags.append("عائلي")
        if item.get("price_level") in (1, "1", "$"):
            tags.append("أسعار اقتصادية")
        if "24 hours" in (item.get("current_status") or "").lower():
            tags.append("مفتوح متأخر")
        for tag_name in tags:
            tag_row = con.execute("SELECT id FROM tag WHERE name=?", (tag_name,)).fetchone()
            if tag_row is not None:
                con.execute(
                    "INSERT OR IGNORE INTO place_tag(place_id, tag_id) VALUES(?,?)", (place_id, tag_row["id"])
                )
        saved += 1
    con.commit()
    return saved


@app.get("/api/places")
def search(q: str = "", city: str = "", type: str = "", tag: str = "", google: int = 0):
    google_result = "no"
    with db() as con:
        items = search_places(con, q, city, type, tag)
        wants_google = google == 1 or (q != "" and len(items) == 0)
        if wants_google and q != "":
            if not scrappa.key():
                google_result = "no_key"
            elif city not in CITIES:
                google_result = "need_city"
            elif q in TRIED:
                google_result = "tried"
            else:
                TRIED.add(q)
                try:
                    if google_places(con, q, city) > 0:
                        google_result = "ok"
                    else:
                        google_result = "empty"
                except Exception:
                    google_result = "error"
                items = search_places(con, q, city, type, tag)
    return {"total": len(items), "items": items, "google": google_result}


@app.get("/api/trending")
def get_trending(city: str = "", type: str = ""):
    sql = "SELECT * FROM place WHERE 1=1"
    args = []
    if city:
        sql += " AND city = ?"
        args.append(city)
    if type:
        sql += " AND type = ?"
        args.append(type)
    sql += " ORDER BY rating DESC, id DESC LIMIT 10"
    with db() as con:
        rows = con.execute(sql, args).fetchall()
        items = [place_dict(con, row) for row in rows]
    return {"items": items}


@app.get("/api/places/{place_id}")
def place_detail(place_id: int, user=Depends(current_user)):
    with db() as con:
        row = con.execute("SELECT * FROM place WHERE id=?", (place_id,)).fetchone()
        if row is None:
            raise HTTPException(404, "المكان مش موجود")
        place = place_dict(con, row)
        review_rows = con.execute(
            "SELECT review.stars, review.comment, user.username FROM review"
            " JOIN user ON user.id = review.user_id WHERE review.place_id=? ORDER BY review.id DESC",
            (place_id,),
        ).fetchall()
        place["review_list"] = [
            {"username": r["username"], "stars": r["stars"], "comment": r["comment"]} for r in review_rows
        ]
        place["my_review"] = None
        if user is not None:
            mine = con.execute(
                "SELECT stars, comment FROM review WHERE place_id=? AND user_id=?", (place_id, user["id"])
            ).fetchone()
            if mine is not None:
                place["my_review"] = {"stars": mine["stars"], "comment": mine["comment"]}
    return place


@app.post("/api/places")
def add_place(data: PlaceIn, user=Depends(login_required)):
    if data.city not in CITIES:
        raise HTTPException(400, "المدينة مش معروفة")
    if data.type not in ("cafe", "restaurant"):
        raise HTTPException(400, "النوع لازم يكون cafe أو restaurant")
    with db() as con:
        cursor = con.execute(
            "INSERT INTO place(name, type, city, address, maps_url, image, rating, added_by) VALUES(?,?,?,?,?,?,0,?)",
            (data.name, data.type, data.city, data.address, data.maps_url, data.image, user["id"]),
        )
        place_id = cursor.lastrowid
        for tag_name in data.tags:
            tag_row = con.execute("SELECT id FROM tag WHERE name=?", (tag_name,)).fetchone()
            if tag_row is not None:
                con.execute("INSERT OR IGNORE INTO place_tag(place_id, tag_id) VALUES(?,?)", (place_id, tag_row["id"]))
        con.commit()
        row = con.execute("SELECT * FROM place WHERE id=?", (place_id,)).fetchone()
        return place_dict(con, row)


@app.post("/api/places/{place_id}/reviews")
def add_review(place_id: int, data: ReviewIn, user=Depends(login_required)):
    if data.stars < 1 or data.stars > 5:
        raise HTTPException(400, "النجوم من 1 لـ 5")
    with db() as con:
        place = con.execute("SELECT * FROM place WHERE id=?", (place_id,)).fetchone()
        if place is None:
            raise HTTPException(404, "المكان مش موجود")
        old = con.execute(
            "SELECT id FROM review WHERE place_id=? AND user_id=?", (place_id, user["id"])
        ).fetchone()
        if old is None:
            con.execute(
                "INSERT INTO review(user_id, place_id, stars, comment) VALUES(?,?,?,?)",
                (user["id"], place_id, data.stars, data.comment),
            )
        else:
            con.execute(
                "UPDATE review SET stars=?, comment=? WHERE id=?", (data.stars, data.comment, old["id"])
            )
        average = con.execute("SELECT AVG(stars) FROM review WHERE place_id=?", (place_id,)).fetchone()[0]
        con.execute("UPDATE place SET rating=? WHERE id=?", (average, place_id))
        if old is None:
            message = "فيه تقييم جديد على " + place["name"]
            neighbours = con.execute(
                "SELECT id FROM user WHERE city=? AND id<>?", (place["city"], user["id"])
            ).fetchall()
            for neighbour in neighbours:
                con.execute(
                    "INSERT INTO notification(user_id, place_id, message) VALUES(?,?,?)",
                    (neighbour["id"], place_id, message),
                )
        con.commit()
    return place_detail(place_id, user)


@app.get("/api/notifications")
def notifications(user=Depends(login_required)):
    with db() as con:
        rows = con.execute(
            "SELECT id, place_id, message, is_read FROM notification WHERE user_id=? ORDER BY id DESC",
            (user["id"],),
        ).fetchall()
    return {"items": [dict(row) for row in rows]}


@app.post("/api/notifications/{notification_id}/read")
def mark_as_read(notification_id: int, user=Depends(login_required)):
    with db() as con:
        con.execute(
            "UPDATE notification SET is_read=1 WHERE id=? AND user_id=?", (notification_id, user["id"])
        )
        con.commit()
        rows = con.execute(
            "SELECT id, place_id, message, is_read FROM notification WHERE user_id=? ORDER BY id DESC",
            (user["id"],),
        ).fetchall()
    return {"items": [dict(row) for row in rows]}


app.mount("/static", StaticFiles(directory=str(WEB)), name="static")


@app.get("/{path:path}")
def spa(path: str):
    if path.startswith("api/"):
        raise HTTPException(404, "مش موجود")
    return FileResponse(WEB / "index.html")