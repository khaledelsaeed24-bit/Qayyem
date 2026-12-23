

import json
import os
import urllib.parse
import urllib.request

URL = "https://scrappa.co/api/maps/"


def key():
    api_key = os.environ.get("SCRAPPA_API_KEY", "").strip()
    if api_key:
        return api_key
    if os.path.exists("scrappa.key.txt"):
        with open("scrappa.key.txt", encoding="utf-8") as f:
            return f.read().strip()
    return ""


def call(path, **params):
    params["hl"] = "ar"
    params["gl"] = "eg"
    url = URL + path + "?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers={"x-api-key": key()})
    with urllib.request.urlopen(request, timeout=40) as response:
        data = json.loads(response.read())
    return data.get("items", [])
