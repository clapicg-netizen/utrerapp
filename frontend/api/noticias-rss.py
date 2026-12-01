from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from http.server import BaseHTTPRequestHandler
import json
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree

FEEDS = {
    "Utrera Digital": "https://www.utreradigital.com/web/feed/",
    "Uvitel Online": "https://uvitelonline.com/category/utrera/feed/",
    "Utrera al Día": "https://utreraaldia.com/feed/",
}
MAX_BYTES = 2_000_000


def read_feed(source, feed):
    request = Request(feed, headers={"User-Agent": "UtrerApp Noticias/1.0", "Accept": "application/rss+xml, application/xml, text/xml"})
    with urlopen(request, timeout=5) as response:
        payload = response.read(MAX_BYTES + 1)
    if len(payload) > MAX_BYTES or b"<!DOCTYPE" in payload.upper() or b"<!ENTITY" in payload.upper():
        raise ValueError("Invalid RSS payload")

    host = urlsplit(feed).hostname.removeprefix("www.")
    articles = {}
    for item in ElementTree.fromstring(payload).findall("./channel/item"):
        title = " ".join(unescape(item.findtext("title", "")).split())
        link = item.findtext("link", "").strip()
        url = urlsplit(link)
        if not title or url.scheme != "https" or not url.hostname or url.hostname.removeprefix("www.") != host:
            continue
        if not url.path.strip("/") or url.path.rstrip("/") == urlsplit(feed).path.removesuffix("feed/").rstrip("/"):
            continue
        try:
            published = parsedate_to_datetime(item.findtext("pubDate", ""))
        except (ValueError, TypeError, OverflowError):
            continue
        if published.tzinfo is None:
            continue
        articles[link] = {
            "id": link,
            "source": source,
            "category": unescape(item.findtext("category", "")).strip(),
            "headline": title,
            "published_at": published.astimezone(timezone.utc).isoformat(),
            "url": link,
        }
    return sorted(articles.values(), key=lambda article: article["published_at"], reverse=True)[:12]


def collect_news():
    articles = []
    successful = []
    with ThreadPoolExecutor(max_workers=len(FEEDS)) as pool:
        pending = {source: pool.submit(read_feed, source, feed) for source, feed in FEEDS.items()}
        for source, future in pending.items():
            try:
                results = future.result()
            except (OSError, ValueError, ElementTree.ParseError):
                continue
            if results:
                successful.append(source)
                articles.extend(results)

    return {
        "articles": sorted(articles, key=lambda article: article["published_at"], reverse=True),
        "sources": successful,
        "updatedAt": datetime.now(timezone.utc).isoformat() if successful else None,
    }


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        news = collect_news()
        payload = json.dumps(news, ensure_ascii=False).encode("utf-8")
        self.send_response(200 if news["sources"] else 503)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        if news["sources"]:
            ttl = 180 if len(news["sources"]) == len(FEEDS) else 60
            self.send_header("Vercel-CDN-Cache-Control", f"public, s-maxage={ttl}")
        self.end_headers()
        self.wfile.write(payload)
