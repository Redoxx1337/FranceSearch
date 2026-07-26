from flask import Flask, request, jsonify
import requests
import json
import re
from concurrent.futures import ThreadPoolExecutor, as_completed

app = Flask(__name__)

# ===== API КЛЮЧИ =====
JITLER_KEY = "vYJ6HySY0cL6mljjXdDRwJlM"
ANYSCAN_KEY = "UgxBDaDSZCXqEJHuq-OYZA"
CEREBRA_KEY = "ca_4oOeTcjU0dYTU_O6yl1Spg5s2JzseZEzVr2_dYL7rmI"
RAIDFIND_KEY = "rf_live_cc83ac8c6c518f07193f7c73a4ec02f053408368b2c1d20a"

# ============================================================
# ПОИСК ПО API
# ============================================================

def search_jitler(query_type, query):
    type_map = {
        "phone": "number", "fio": "sherlock", "email": "sherlock",
        "ip": "sherlock", "domain": "sherlock", "sherlock": "sherlock",
        "vk": "vks", "github": "sherlock", "telegram": "sherlock",
        "nick": "sherlock", "inn": "sherlock", "passport": "sherlock",
        "auto": "sherlock"
    }
    jtype = type_map.get(query_type, "sherlock")
    headers = {
        "Authorization": f"Bearer {JITLER_KEY}",
        "Content-Type": "application/json"
    }
    try:
        resp = requests.post(
            "https://api.jitler.top/search",
            json={"type": jtype, "query": query, "page": 1},
            headers=headers,
            timeout=10
        )
        data = resp.json()
        if data.get("response") and isinstance(data["response"], dict) and len(data["response"]) > 0:
            return data
        return None
    except:
        return None

def search_anyscan(query_type, query):
    endpoint_map = {
        "phone": "search", "email": "search", "ip": "ipinfo",
        "domain": "whois", "github": "github", "fio": "search"
    }
    endpoint = endpoint_map.get(query_type, "search")
    url = f"https://anyscan.duckdns.org/api/v1/{endpoint}"
    headers = {"Authorization": f"Bearer {ANYSCAN_KEY}"}
    params = {}
    if endpoint == "search":
        params = {"type": "phone" if query_type == "phone" else "email", "q": query, "limit": 50}
    elif endpoint == "ipinfo":
        params = {"ip": query}
    elif endpoint == "whois":
        params = {"domain": query}
    elif endpoint == "github":
        params = {"username": query}
    try:
        resp = requests.get(url, params=params, headers=headers, timeout=10)
        data = resp.json()
        if data and len(data) > 0:
            return data
        return None
    except:
        return None

def search_cerebra(query_type, query):
    try:
        headers = {
            "Authorization": f"Bearer {CEREBRA_KEY}",
            "Content-Type": "application/json"
        }
        resp = requests.post(
            "https://cerera.cc/api/v1/search",
            json={"query": query, "type": query_type},
            headers=headers,
            timeout=10
        )
        if resp.status_code == 200:
            data = resp.json()
            if data and len(data) > 0:
                return data
        return None
    except:
        return None

def search_raidfind(query_type, query):
    raid_types = ["phone", "email", "fio", "telegram", "vk", "nick", "ip", "inn", "passport", "auto"]
    raid_type = query_type if query_type in raid_types else "auto"
    try:
        headers = {
            "X-API-Key": RAIDFIND_KEY,
            "Content-Type": "application/json",
            "User-Agent": "FranceTool/2.0"
        }
        resp = requests.post(
            "https://api.raidfind.cc/v1/search",
            json={"query": query, "search_type": raid_type},
            headers=headers,
            timeout=10
        )
        if resp.status_code == 200:
            data = resp.json()
            if data and data.get("result_count", 0) > 0:
                return data
        return None
    except:
        return None

# ============================================================
# ПАРСИНГ
# ============================================================

def extract_entities(results, query):
    entities = {
        "phones": [], "emails": [], "urls": [],
        "ips": [], "names": [], "socials": [], "addresses": []
    }

    def extract_recursive(obj, depth=0):
        if depth > 5 or not obj:
            return
        if isinstance(obj, str):
            phones = re.findall(r'\+?\d[\d\-\(\)\s]{7,15}\d', obj)
            for p in phones:
                if len(re.sub(r'\D', '', p)) > 5:
                    entities["phones"].append(p)
            emails = re.findall(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', obj)
            for e in emails:
                entities["emails"].append(e)
            urls = re.findall(r'https?://[^\s<>"{}|\\^`\[\]]+', obj)
            for u in urls:
                entities["urls"].append(u)
            ips = re.findall(r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}', obj)
            for i in ips:
                entities["ips"].append(i)
            names = re.findall(r'[А-Я][а-я]+\s+[А-Я][а-я]+', obj)
            for n in names:
                entities["names"].append(n)
            return
        if isinstance(obj, list):
            for item in obj:
                extract_recursive(item, depth + 1)
            return
        if isinstance(obj, dict):
            for key, val in obj.items():
                kl = key.lower()
                if isinstance(val, str) and len(val) > 2:
                    if any(x in kl for x in ["phone", "tel", "mobile"]):
                        if len(re.sub(r'\D', '', val)) > 5:
                            entities["phones"].append(val)
                    elif "email" in kl or "mail" in kl:
                        if "@" in val:
                            entities["emails"].append(val)
                    elif "url" in kl or "link" in kl:
                        if "http" in val:
                            entities["urls"].append(val)
                    elif "ip" in kl:
                        if re.match(r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}', val):
                            entities["ips"].append(val)
                    elif any(x in kl for x in ["name", "username", "login", "fio"]):
                        if len(val) > 1:
                            entities["names"].append(val)
                    elif any(x in kl for x in ["social", "profile", "vk"]):
                        entities["socials"].append(val)
                extract_recursive(val, depth + 1)

    for source, data in results.items():
        extract_recursive(data)

    for key in entities:
        entities[key] = list(set([x for x in entities[key] if x and x != query]))
        if key == "phones":
            entities[key] = [x for x in entities[key] if len(re.sub(r'\D', '', x)) > 5]

    return entities

def build_links(entities, query):
    links = []
    for etype, values in entities.items():
        for value in values[:30]:
            if value and value != query:
                links.append({"source": query, "target": value, "type": etype})
    return links

# ============================================================
# ОСНОВНОЙ ЭНДПОИНТ
# ============================================================

@app.route("/", methods=["POST"])
def search():
    data = request.json
    query = data.get("query", "").strip()
    query_type = data.get("type", "phone")

    if not query:
        return jsonify({"success": False, "error": "Empty query"}), 400

    results = {}

    with ThreadPoolExecutor(max_workers=4) as executor:
        futures = {
            executor.submit(search_jitler, query_type, query): "Jitler",
            executor.submit(search_anyscan, query_type, query): "AnyScan",
            executor.submit(search_cerebra, query_type, query): "Cerebra",
            executor.submit(search_raidfind, query_type, query): "RaidFind",
        }
        for future in as_completed(futures):
            key = futures[future]
            try:
                result = future.result(timeout=12)
                if result:
                    results[key] = result
            except:
                pass

    if not results:
        return jsonify({"success": False, "results": {}, "entities": {}, "links": []})

    entities = extract_entities(results, query)
    links = build_links(entities, query)

    return jsonify({
        "success": True,
        "results": results,
        "entities": entities,
        "links": links
    })