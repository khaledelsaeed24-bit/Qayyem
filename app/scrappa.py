"""
Scrappa: الخدمة اللي بنجيب منها أماكن خرائط جوجل.
كل نداء بـ كريدت واحدة، فمش بننادي إلا لما المستخدم يبحث عن حاجة مش موجودة عندنا.
المفتاح بيتقرا من SCRAPPA_API_KEY أو من ملف scrappa.key.txt جنب run.bat.
"""

import json
import os
import urllib.parse
import urllib.request

URL = "https://scrappa.co/api/maps/"


def key():
    """بترجّع مفتاح Scrappa، أو نص فاضي لو مفيش مفتاح."""
    api_key = os.environ.get("SCRAPPA_API_KEY", "").strip()
    if api_key:
        return api_key
    if os.path.exists("scrappa.key.txt"):
        with open("scrappa.key.txt", encoding="utf-8") as f:
            return f.read().strip()
    return ""


def call(path, **params):
    """نداء واحد لـ Scrappa، وبترجّع ليستة النتايج (items).
    path بيبقى simple-search، واللغة عربي والدولة مصر."""
    params["hl"] = "ar"
    params["gl"] = "eg"
    url = URL + path + "?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers={"x-api-key": key()})
    with urllib.request.urlopen(request, timeout=40) as response:
        data = json.loads(response.read())
    return data.get("items", [])
