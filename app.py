import os
import re
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_FILE = os.path.join(os.path.dirname(__file__), "feed_cache.xml")
NAMESPACES = {"atom": "http://www.w3.org/2005/Atom"}


def clean_html_to_text(html_str):
    """Converts HTML release note content into clean plain text suitable for tweeting."""
    text = html_str

    # Replace links with text + URL format. e.g. <a href="url">text</a> -> text (url)
    def link_replacer(match):
        url = match.group(1).strip()
        link_text = match.group(2).strip()
        link_text = re.sub(r"<[^>]+>", "", link_text)  # Clean nested tags inside anchor
        if url.startswith("http"):
            return f"{link_text} ({url})"
        return link_text

    text = re.sub(
        r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>',
        link_replacer,
        text,
        flags=re.IGNORECASE,
    )

    # Strip all other HTML tags
    text = re.sub(r"<[^>]+>", " ", text)

    # Unescape HTML entities
    text = text.replace("&nbsp;", " ")
    text = text.replace("&amp;", "&")
    text = text.replace("&lt;", "<")
    text = text.replace("&gt;", ">")
    text = text.replace("&quot;", '"')
    text = text.replace("&#39;", "'")

    # Clean up whitespace
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def parse_entry_content(content_html, default_category="Update"):
    """Splits an entry's content into separate updates based on <h3> tags.

    Example structure:
    <h3>Feature</h3>
    <p>Details...</p>
    <h3>Issue</h3>
    <p>Details...</p>
    """
    pattern = r"<h3>(.*?)</h3>"
    matches = list(re.finditer(pattern, content_html, re.IGNORECASE))

    if not matches:
        return [
            {
                "category": default_category,
                "content_html": content_html.strip(),
                "plain_text": clean_html_to_text(content_html),
            }
        ]

    items = []
    # If there is content before the first h3, capture it
    if matches[0].start() > 0:
        pre_content = content_html[: matches[0].start()].strip()
        if pre_content:
            items.append(
                {
                    "category": default_category,
                    "content_html": pre_content,
                    "plain_text": clean_html_to_text(pre_content),
                }
            )

    # Process all h3 sections
    for i, match in enumerate(matches):
        category = match.group(1).strip()
        start = match.end()
        end = (
            matches[i + 1].start() if i + 1 < len(matches) else len(content_html)
        )
        block_content = content_html[start:end].strip()
        items.append(
            {
                "category": category,
                "content_html": block_content,
                "plain_text": clean_html_to_text(block_content),
            }
        )

    return items


def fetch_and_parse_feed(force_refresh=False):
    """Fetches the XML feed, falls back to cache if request fails, and parses items."""
    xml_data = None
    fetched_live = False

    if not force_refresh and os.path.exists(CACHE_FILE):
        try:
            with open(CACHE_FILE, "rb") as f:
                xml_data = f.read()
        except Exception as e:
            print(f"Error reading cache: {e}")

    if xml_data is None:
        try:
            # Add User-Agent header to behave politely
            req = urllib.request.Request(
                FEED_URL, headers={"User-Agent": "BigQuery Release Notes Client"}
            )
            with urllib.request.urlopen(req, timeout=10) as response:
                xml_data = response.read()
            fetched_live = True
            # Cache the successfully fetched XML
            with open(CACHE_FILE, "wb") as f:
                f.write(xml_data)
        except Exception as e:
            print(f"Failed to fetch live feed: {e}")
            # Try to fall back to cache if force_refresh failed
            if force_refresh and os.path.exists(CACHE_FILE):
                try:
                    with open(CACHE_FILE, "rb") as f:
                        xml_data = f.read()
                except Exception as cache_err:
                    print(f"Error reading cache during fallback: {cache_err}")

    if xml_data is None:
        raise Exception("Could not fetch release notes feed and no cache is available.")

    # Parse XML data
    root = ET.fromstring(xml_data)
    entries = []

    # Iterate over feed entries
    item_counter = 0
    for entry_node in root.findall("atom:entry", NAMESPACES):
        # Entry date from <title> or <updated>
        title_node = entry_node.find("atom:title", NAMESPACES)
        date_str = title_node.text if title_node is not None else "Unknown Date"

        updated_node = entry_node.find("atom:updated", NAMESPACES)
        updated_raw = updated_node.text if updated_node is not None else ""

        link_node = entry_node.find("atom:link[@rel='alternate']", NAMESPACES)
        if link_node is None:
            link_node = entry_node.find("atom:link", NAMESPACES)
        alternate_link = (
            link_node.attrib.get("href")
            if link_node is not None
            else "https://cloud.google.com/bigquery/docs/release-notes"
        )

        content_node = entry_node.find("atom:content", NAMESPACES)
        content_html = content_node.text if content_node is not None else ""

        # Parse sub-updates in the HTML content
        sub_items = parse_entry_content(content_html)

        for sub_item in sub_items:
            # Create a unique ID for each sub-item
            sub_id = f"{date_str.replace(' ', '_')}_{item_counter}"
            item_counter += 1

            entries.append(
                {
                    "id": sub_id,
                    "date": date_str,
                    "updated_raw": updated_raw,
                    "link": alternate_link,
                    "category": sub_item["category"],
                    "content_html": sub_item["content_html"],
                    "plain_text": sub_item["plain_text"],
                }
            )

    return entries, fetched_live


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/release-notes")
def get_release_notes():
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    try:
        notes, fetched_live = fetch_and_parse_feed(force_refresh=force_refresh)
        return jsonify(
            {
                "success": True,
                "notes": notes,
                "fetched_live": fetched_live,
                "count": len(notes),
            }
        )
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)
