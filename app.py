from flask import Flask, request, jsonify, render_template
import requests
import sqlite3
import time
from datetime import datetime

app = Flask(__name__)


def get_db():
    conn = sqlite3.connect("history.db")
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS checks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            url TEXT NOT NULL,
            status TEXT NOT NULL,
            response_time INTEGER,
            checked_at TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/check", methods=["POST"])
def check_url():
    data = request.get_json()
    url = data.get("url", "").strip()

    if not url:
        return jsonify({"error": "Please enter a URL"}), 400

    if not url.startswith("http://") and not url.startswith("https://"):
        url = "https://" + url

    start = time.time()
    status = "DOWN"
    response_time = None
    error_msg = None

    try:
        resp = requests.get(url, timeout=10)
        response_time = int((time.time() - start) * 1000)
        if 200 <= resp.status_code < 400:
            status = "UP"
        else:
            status = "DOWN"
    except requests.exceptions.ConnectionError:
        error_msg = "Website unreachable"
    except requests.exceptions.Timeout:
        error_msg = "Request timed out"
    except requests.exceptions.InvalidURL:
        error_msg = "Invalid URL"
    except Exception:
        error_msg = "Something went wrong"

    checked_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    conn = get_db()
    conn.execute(
        "INSERT INTO checks (url, status, response_time, checked_at) VALUES (?, ?, ?, ?)",
        (url, status, response_time, checked_at)
    )
    conn.commit()
    conn.close()

    return jsonify({
        "url": url,
        "status": status,
        "response_time": response_time,
        "checked_at": checked_at,
        "error": error_msg
    })


@app.route("/history", methods=["GET"])
def get_history():
    url = request.args.get("url", "").strip()

    conn = get_db()

    if url:
        rows = conn.execute(
            "SELECT * FROM checks WHERE url = ? ORDER BY id DESC LIMIT 10",
            (url,)
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM checks ORDER BY id DESC LIMIT 50"
        ).fetchall()

    conn.close()

    history = []
    for row in rows:
        history.append({
            "url": row["url"],
            "status": row["status"],
            "response_time": row["response_time"],
            "checked_at": row["checked_at"]
        })

    return jsonify(history)


@app.route("/uptime", methods=["GET"])
def get_uptime():
    url = request.args.get("url", "").strip()
    if not url:
        return jsonify({"error": "URL required"}), 400

    conn = get_db()
    rows = conn.execute(
        "SELECT status FROM checks WHERE url = ? ORDER BY id DESC LIMIT 10",
        (url,)
    ).fetchall()
    conn.close()

    if not rows:
        return jsonify({"uptime": None, "total": 0})

    total = len(rows)
    up_count = sum(1 for r in rows if r["status"] == "UP")
    uptime_pct = round((up_count / total) * 100, 1)

    return jsonify({"uptime": uptime_pct, "total": total, "up": up_count})


@app.route("/urls", methods=["GET"])
def get_tracked_urls():
    conn = get_db()
    rows = conn.execute(
        "SELECT DISTINCT url FROM checks ORDER BY url"
    ).fetchall()
    conn.close()
    return jsonify([row["url"] for row in rows])


if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000)
