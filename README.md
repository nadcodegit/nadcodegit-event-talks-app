# BigQuery Release Notes Tracker

A modern, high-fidelity web application built with a **Python Flask** backend and a **vanilla HTML, JavaScript, and CSS** frontend. It fetches, parses, and formats the official Google Cloud BigQuery Release Notes feed, and enables sharing individual updates directly to X (Twitter).

## Features
- **Live Feed Parsing**: Fetches the official Google Cloud BigQuery Atom XML feed.
- **Granular Updates**: Splits daily entries into discrete updates (Features, Announcements, Issues, Deprecations) so you can tweet about specific items instead of a whole day's worth of mixed news.
- **Offline / Cache Fallback**: Saves a local cache copy (`feed_cache.xml`) of the feed XML so the app remains fully functional if offline or if Google's feed is down.
- **Instant Search**: Client-side full-text search across categories, dates, and contents.
- **Filter Pills**: Fast filtering to isolate Features, Announcements, Issues, Deprecations, or other updates.
- **Interactive Tweet Composer**: A customized, high-fidelity compose modal with a character counter, dynamic SVG circular progress ring (warns at 260 characters, errors and disables posting at 280), and automatic truncation of long updates with a "Read more" link.
- **Premium Dark Mode**: Built with custom CSS featuring deep dark-blue layouts, glowing ambient orbs, modern typography (`Plus Jakarta Sans`), and glassmorphism elements.

## Getting Started

### Prerequisites
- Python 3.x
- Flask (`pip install flask`)

### Installation & Run

1. Clone or navigate to the directory:
   ```bash
   cd C:\Users\ZenBook\bq-release-notes
   ```

2. Run the application:
   ```bash
   python app.py
   ```

3. Open your browser and navigate to:
   ```
   http://127.0.0.1:5000
   ```

## Project Structure
- [app.py](file:///C:/Users/ZenBook/bq-release-notes/app.py) - Flask backend, feed fetcher, and XML parser.
- [templates/index.html](file:///C:/Users/ZenBook/bq-release-notes/templates/index.html) - Application frontend structure, Modal UI, loading skeletons, and icons.
- [static/css/style.css](file:///C:/Users/ZenBook/bq-release-notes/static/css/style.css) - Custom modern dark theme stylesheets, color-coded badges, and micro-animations.
- [static/js/main.js](file:///C:/Users/ZenBook/bq-release-notes/static/js/main.js) - State management, AJAX API client, filters, search, and tweet composer logic.
