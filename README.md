# HISORA

An expense tracker in an Indian ledger (bahi-khata) style, built with plain HTML, CSS and JavaScript.

## Features

- Add, edit and delete expenses (Food, Transport, Shopping, Other)
- Quick Fill: type `1,200 pizza yesterday` to fill the form
- Receipt scanning with Tesseract.js
- Category suggestions that learn from your expenses (Naive Bayes, with keyword rules as backup)
- Warning for unusually large expenses
- Monthly total, biggest category, monthly insight and budget progress
- "Ask your expenses": answers common questions about your spending (rule-based)
- Charts for this month by category and the last 6 months
- Search and filters
- JSON backup and restore, CSV export
- Dark and light themes

## How to run

1. Download all the files into one folder.
2. Open `index.html` in a browser.

Receipt scanning needs an internet connection.

## Files

- `index.html`: page structure
- `style.css`: design and themes
- `script.js`: app logic
- `bg-light.jpeg`, `bg-dark.jpeg`: optional backgrounds (a plain colour shows without them)

## Your data

Expenses are saved in your browser's local storage, not on a server. Export a backup before clearing browser data.

## Built with

HTML, CSS, JavaScript and Tesseract.js. Developed with help from AI tools.
