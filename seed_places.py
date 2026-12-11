"""
سكربت منفصل، مش جزء من كود الموقع.
شغلته: يملا الداتابيز بمطاعم وكافيهات حقيقية من خرائط جوجل (Scrappa)، عشان الموقع يبدأ وفيه أماكن.

كل كلمة بحث = كريدت واحدة في Scrappa، فالسكربت بيقولك قبل ما يصرف كام كريدت بالظبط.
الجداول زي الـ ERD بالحرف: بيكتب في place و place_tag بس، ومن غير أي ريفيوهات جوجل.

طريقة التشغيل من فولدر المشروع:

    python seed_places.py --all           # كل مدن الموقع اللي لسه فاضية، وبيقولك الكريدت الأول
    python seed_places.py                 # المدن اللي في CITIES_TO_FILL تحت
    python seed_places.py mansoura cairo  # مدن تانية بالكود بتاعها
    python seed_places.py --if-empty      # يملا بس لو الداتابيز فاضية (ده اللي run.bat بيعمله)
    python seed_places.py --refresh       # يجيب تاني لكل مدينة عندها أماكن، وبيحدّث عدد تقييمات جوجل
"""

import sys

from app import scrappa
from app.main import CITIES, db, google_places  # استيراد app.main بيعمل الجداول لو مش موجودة

# المدن اللي بنملاها، وكلمتين بحث لكل مدينة (يعني كريدتين لكل مدينة)
CITIES_TO_FILL = ['cairo', 'giza', 'alexandria', 'mansoura', 'tanta', 'zagazig', 'damietta',
 'portsaid', 'ismailia', 'suez', 'hurghada', 'sharm', 'luxor', 'aswan',
 'assiut', 'fayoum', 'minya', 'shebin', 'banha', 'kafr']
QUERIES = ["مطاعم", "كافيهات"]


def count_places(con, city=None):
    """عدد الأماكن في الداتابيز، أو في مدينة واحدة لو اتبعتت."""
    if city is None:
        return con.execute("SELECT COUNT(*) FROM place").fetchone()[0]
    return con.execute("SELECT COUNT(*) FROM place WHERE city=?", (city,)).fetchone()[0]


def fill_city(con, city):
    """بنجيب كلمات البحث للمدينة، وبنحفظ اللي ينفع، وبترجّع عدد اللي اتحفظ."""
    saved = 0
    for q in QUERIES:
        try:
            saved += google_places(con, q, city)
        except Exception as error:
            print("   مشكلة في البحث عن", q, ":", error)
    return saved


def main():
    args = sys.argv[1:]
    only_if_empty = "--if-empty" in args
    refresh = "--refresh" in args
    fill_all = "--all" in args

    # --all يعني كل مدن الموقع. غير كده المدن اللي كتبتها، أو CITIES_TO_FILL
    if fill_all:
        cities = list(CITIES)
    else:
        cities = [a for a in args if not a.startswith("--")] or CITIES_TO_FILL

    if only_if_empty:
        with db() as con:
            total = count_places(con)
        if total > 0:
            print("الداتابيز فيها", total, "مكان خلاص، فمش هنجيب حاجة.")
            return

    if not scrappa.key():
        print("مفيش مفتاح Scrappa، فمش هنقدر نجيب أماكن.")
        print("حط المفتاح في ملف scrappa.key.txt جنب run.bat، أو في متغير SCRAPPA_API_KEY.")
        return

    # الأول بنعرف مين هيتجاب ومين مش هيتصرف عليه، ونحسب الكريدت قبل أي نداء
    pending = []
    skipped = 0
    for city in cities:
        if city not in CITIES:
            print("مدينة مش معروفة:", city, "- سيبناها.")
            continue
        with db() as con:
            before = count_places(con, city)
        if before > 0 and not refresh:
            skipped += 1
            continue
        pending.append(city)

    credits = len(QUERIES) * len(pending)
    print("كل كلمة بحث = كريدت واحدة (" + " و".join(QUERIES) + ").")
    print("هنملا", len(pending), "مدينة، يعني", len(QUERIES), "×", len(pending), "=", credits, "كريدت بالكتير.")
    if skipped > 0:
        print("وفيه", skipped, "مدينة فيها أماكن خلاص، مش هنصرف عليها", len(QUERIES) * skipped, "كريدت.")

    if credits == 0:
        print("مفيش حاجة تتجاب.")

    for city in pending:
        print(CITIES[city][0], ": بنجيب من خرائط جوجل...")
        with db() as con:
            saved = fill_city(con, city)
        print("   اتحفظ", saved, "مكان.")

    if skipped > 0 and not refresh:
        print("عايز تحدّث عدد تقييمات جوجل للأماكن القديمة؟ python seed_places.py --all --refresh")

    with db() as con:
        print("المجموع في الداتابيز:", count_places(con), "مكان.")


if __name__ == "__main__":
    main()
