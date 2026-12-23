# قيم - النسخة 20

موقع لتقييم المطاعم والكافيهات في مدن مصر.
الباك إند FastAPI + SQLite، والواجهة HTML و CSS و JavaScript عادي.

## التشغيل

محتاج بايثون 3.10 أو أحدث. من فولدر المشروع في CMD أو PowerShell:

```bat
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --port 8000
```

بعدها افتح `http://localhost:8000`.

(أو دوس دبل كليك على `run.bat` بعد ما البيئة والمكتبات يبقوا جاهزين.)

قاعدة البيانات `qayyem.db` موجودة جوه المشروع وفيها 678 مكان في 20 مدينة، فالموقع بيفتح ببيانات جاهزة على طول.

لو السيرفر قفل على طول، شغّل الأمر من CMD بدل الدبل كليك عشان تشوف رسالة الخطأ.
ولو ظهر `address already in use` يبقى فيه حاجة تانية شغالة على بورت 8000، غيّر الرقم في آخر الأمر.

البحث في خرائط جوجل محتاج مفتاح Scrappa في ملف `scrappa.key.txt` أو في متغير `SCRAPPA_API_KEY`.
من غير مفتاح، الموقع شغال عادي والبحث بيدوّر في الأماكن المحفوظة بس.

## صور من الموقع

![Home page](docs/screenshots/01-home.png)
Home: top-rated places in the selected city, with city and type filters.

![Browse with filters](docs/screenshots/02-browse-filters.png)
Browse: the filter panel - city, type and tags - over the stored places.

![Place page](docs/screenshots/03-place.png)
Place page: photo, address, Google rating and the review form.

![Account page](docs/screenshots/04-account.png)
Account: profile, password change, adding a place, and notifications.

![Search](docs/screenshots/05-search.png)
Search: results for a keyword from the stored places.
