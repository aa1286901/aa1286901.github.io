#!/usr/bin/env python3
"""
Fetch artistName for all apps from Apps_ID_List.txt
Sources: iTunes Lookup API (RU+US), apps1.json, brand mapping for removed apps.
Output: apps2.json
"""

import json
import time
import urllib.request

INPUT_FILE = "Apps_ID_List.txt"
OUTPUT_FILE = "apps2.json"
APPS1_FILE = "apps1.json"
ITUNES_API = "https://itunes.apple.com/lookup"

# === Brand → Developer mapping for apps removed from App Store ===
BRAND_MAP = {
    # AI apps
    "ChatGPT": "OpenAI OpCo, LLC",
    "Claude": "Anthropic, PBC",
    "Grok": "X Corp",
    "GigaChat": "Sber AI",
    "Google Gemini": "Google LLC",
    "Dengi.ru": "Dengi.ru",
    # VPN / Proxy
    "Happ": "Happ",
    "Streisand": "Streisand",
    "V2Box": "V2Box",
    "V2RayTun": "V2RayTun",
    "Keenetic": "Keenetic",
    "Haraba": "Haraba",
    # Media / Streaming
    "Premier": "NTV-Media",
    "Rutube": "VK",
    "Rutube Kids": "VK",
    "Okko": "Okko",
    "Смотрим": "RTR-Media",
    # VK ecosystem
    "ВКонтакте": "VK",
    "ВК Видео": "VK",
    "ВК Видео Live": "VK",
    "ВК Знакомства": "VK",
    "ВК Мессенджер": "VK",
    "ВК Музыка": "VK",
    "ВК Почта": "VK",
    "Одноклассники": "VK",
    "ОК Знакомства": "VK",
    "Mail.ru": "VK",
    "Облако Mail": "VK",
    "Автотека": "VK",
    # Avito
    "Авито": "Avito",
    # Transport
    "РЖД Пассажирам": "Russian Railways",
    "РЖЗ 174": "Russian Railways",
    "Автодор": "Avtodor",
    # Government
    "Госуслуги": "Ministry of Digital Development of Russia",
    "Госключ": "Ministry of Digital Development of Russia",
    "Госуслуги Авто": "Ministry of Digital Development of Russia",
    "Госуслуги Волонтер": "Ministry of Digital Development of Russia",
    "Госуслуги Дом": "Ministry of Digital Development of Russia",
    "Госуслуги Карта болельщика": "Ministry of Digital Development of Russia",
    "Госуслуги Культура": "Ministry of Digital Development of Russia",
    "Госуслуги Моя школа": "Ministry of Digital Development of Russia",
    "Госуслуги Решаем вместе": "Ministry of Digital Development of Russia",
    # Gas stations
    "АЗС Газпромнефть": "Gazprom Neft",
    "АЗС Татнефть": "Tatneft",
    "АЗС Teboil": "Teboil",
    # Banks: Alfa
    "Альфа-Банк": "Alfa-Bank JSC",
    "Альфа-Бизнес": "Alfa-Bank JSC",
    "Альфа-Инвестиции": "Alfa-Bank JSC",
    "Альфа-Капитал": "Alfa-Capital",
    "АльфаСтрахование": "AlfaStrakhovanie",
    # Banks: Sber
    "Сбербанк Онлайн": "Sberbank of Russia",
    "СберБанк Онлайн": "Sberbank of Russia",
    "СберБизнес": "Sberbank of Russia",
    "СберИнвестиции": "Sberbank of Russia",
    # Banks: VTB
    "ВТБ": "VTB Bank",
    "ВТБ Бизнес": "VTB Bank",
    "ВТБ Инвестиции": "VTB Bank",
    # Banks: Tinkoff / T-Bank
    "Тинькофф": "Tinkoff Bank",
    "Т-Банк": "Tinkoff Bank",
    "Т-Инвестиции": "Tinkoff Bank",
    "Т-Учебник": "Tinkoff Bank",
    "Точка Банк": "Point Bank",
    # Banks: Gazprombank
    "Газпромбанк": "Gazprombank",
    "Газпромбанк Инвестиции": "Gazprombank",
    # Banks: Rosselkhozbank
    "Россельхозбанк": "Rosselkhozbank",
    # Banks: MTS
    "МТС Банк": "MTS Bank",
    "МТС Деньги": "MTS Bank",
    "МТС Pay": "MTS Bank",
    # Banks: Post Bank
    "Почта Банк": "Post Bank",
    # Banks: PSB
    "ПСБ": "PSB",
    "ПСБ Бизнес": "PSB",
    # Banks: Sovcombank
    "Совкомбанк": "Sovcombank",
    "Совкомбанк Инвестиции": "Sovcombank",
    "Совкомбанк Страхование": "Sovcombank",
    "Рокетбанк": "Sovcombank",
    # Banks: Russian Standard
    "Банк Русский Стандарт": "Russian Standard Bank",
    # Banks: Ak Bars
    "Ак Барс Онлайн": "AK BARS Bank",
    # Banks: UBRiR
    "УБРиР": "UBRR",
    # Banks: Uralsib
    "Уралсиб": "Uralsib Bank",
    # Financial services
    "Финуслуги": "Finuslugi",
    "ЮMoney": "YooMoney",
    "Единый ЦУПИС": "TSUPIS",
    # AppBank
    "AppBank": "AppBank",
}

def parse_list(filepath):
    apps = []
    with open(filepath, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            parts = line.rsplit(":", 1)
            if len(parts) != 2:
                continue
            title = parts[0].strip()
            app_id = parts[1].strip()
            if app_id:
                apps.append({"title": title, "appstoreId": app_id})
    return apps

def load_apps1():
    try:
        with open(APPS1_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return {str(a["appstoreId"]): a for a in data.get("apps", [])}
    except:
        return {}

def fetch_batch(ids, country="ru"):
    id_str = ",".join(ids)
    url = f"{ITUNES_API}?id={id_str}&country={country}"
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"
    })
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("results", [])
    except Exception as e:
        print(f"  ERROR ({country}): {e}")
        return []

def match_brand(title):
    """Match app title to a known brand and return developer name."""
    for brand, developer in BRAND_MAP.items():
        if title.startswith(brand) or title == brand:
            return developer
    return None

def main():
    apps = parse_list(INPUT_FILE)
    apps1_map = load_apps1()
    print(f"Total apps: {len(apps)}")
    print(f"apps1.json entries: {len(apps1_map)}")

    all_ids = [a["appstoreId"] for a in apps]
    results_map = {}

    # Pass 1: iTunes API with country=ru
    for i in range(0, len(all_ids), 100):
        batch = all_ids[i:i+100]
        print(f"RU batch {i//100 + 1}...")
        for item in fetch_batch(batch, "ru"):
            tid = str(item.get("trackId", ""))
            if tid:
                results_map[tid] = item
        time.sleep(1)

    # Pass 2: iTunes API with country=us
    missing = [aid for aid in all_ids if aid not in results_map and aid not in apps1_map]
    print(f"Missing after RU: {len(missing)}")
    for i in range(0, len(missing), 100):
        batch = missing[i:i+100]
        print(f"US batch {i//100 + 1}...")
        for item in fetch_batch(batch, "us"):
            tid = str(item.get("trackId", ""))
            if tid:
                results_map[tid] = item
        time.sleep(1)

    # Build output
    output_apps = []
    found_itunes = 0
    found_apps1 = 0
    found_brand = 0
    not_found = 0

    for app in apps:
        app_id = app["appstoreId"]
        title = app["title"]

        # Source 1: iTunes API
        itunes_data = results_map.get(app_id, {})
        if itunes_data:
            artist_name = itunes_data.get("artistName", "")
            itunes_title = itunes_data.get("trackName", "")
            final_title = itunes_title if itunes_title else title
            entry = {
                "title": final_title,
                "appstoreId": app_id,
                "artistName": artist_name if artist_name else "Unknown"
            }
            if artist_name:
                found_itunes += 1
            else:
                not_found += 1
            output_apps.append(entry)
            continue

        # Source 2: apps1.json
        apps1_data = apps1_map.get(app_id, {})
        if apps1_data and apps1_data.get("artistName"):
            entry = {
                "title": apps1_data.get("title", title),
                "appstoreId": app_id,
                "artistName": apps1_data["artistName"]
            }
            found_apps1 += 1
            output_apps.append(entry)
            continue

        # Source 3: Brand mapping
        brand_dev = match_brand(title)
        if brand_dev:
            entry = {
                "title": title,
                "appstoreId": app_id,
                "artistName": brand_dev
            }
            found_brand += 1
            output_apps.append(entry)
            continue

        # Source 4: Unknown
        entry = {
            "title": title,
            "appstoreId": app_id,
            "artistName": "Unknown"
        }
        not_found += 1
        output_apps.append(entry)

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump({"apps": output_apps}, f, ensure_ascii=False, indent=2)

    print(f"\n=== Results ===")
    print(f"  Found via iTunes API: {found_itunes}")
    print(f"  Found via apps1.json: {found_apps1}")
    print(f"  Found via brand map:  {found_brand}")
    print(f"  Not found:            {not_found}")
    print(f"  Total:                {len(output_apps)}")

    if not_found > 0:
        print(f"\nStill unknown:")
        for a in output_apps:
            if a["artistName"] == "Unknown":
                print(f"  {a['title']} ({a['appstoreId']})")

if __name__ == "__main__":
    main()
