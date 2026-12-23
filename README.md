# QAYYEM

Backend: FastAPI + SQLite. Frontend: HTML, CSS, JavaScript.

موقع لتقييم المطاعم والكافيهات في مدن مصر.


البحث في خرائط جوجل محتاج مفتاح Scrappa في ملف `scrappa.key.txt` ( تمت اضافه مفتاح للاختبار ) 
من غير مفتاح، الموقع شغال عادي والبحث بيدور في الأماكن المحفوظة في داتابيز بس.



## How to run?

Requires Python 3.10+. From the project folder in CMD:

```bat
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --port 8000
```

## Screenshots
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
