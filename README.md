# Website Uptime Monitor

A simple tool to check if a website is up or down. Built with Flask and SQLite.

## Features

- Check any URL and see if its UP or DOWN
- Shows response time in milliseconds
- Keeps history of last 10 checks per URL
- Shows uptime percentage based on recent checks
- Auto refresh every 10 seconds (optional)
- Track multiple URLs from the same dashboard

## How to run

1. Install dependencies:
   ```
   pip install -r requirements.txt
   ```

2. Run the app:
   ```
   python app.py
   ```

3. Open your browser and go to `http://localhost:5000`

## Tech used

- Python / Flask
- SQLite (via built in sqlite3 module)
- Vanilla JS for the frontend
