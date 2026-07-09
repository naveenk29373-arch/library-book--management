# The Circulation Desk — Library Management System

This is a local Library Management System featuring a clean, vintage aesthetic interface and a Node.js / Express backend with persistent JSON database storage.

## Features
- **Dashboard**: Live counter of total titles, copies available, copies on loan, and overdue alerts.
- **Catalog**: Look up and add books using ISBN/barcodes (via Open Library integration) or input them manually.
- **Circulation**: Real-time issuing and returns. Live stamp cards indicating "on loan" or overdue days.
- **Fines**: Automatic fine tracking based on days overdue and customizable daily fine rates.
- **Overdue Alerts**: Auto-generated email templates and summary sheets for overdue notices.
- **Settings**: Adjust library name, daily fine rate, and loan periods, or reset the system database.

---

## Getting Started

Follow these steps to run the application on your computer:

### 1. Prerequisites
Ensure you have **Node.js** (v16 or higher) installed on your machine. You can download it from [nodejs.org](https://nodejs.org/).

### 2. Open in VS Code
Extract the provided `library-management.zip` file, open VS Code, and select **File > Open Folder...**, then select the extracted folder.

### 3. Install Dependencies
Open a terminal in VS Code (select **Terminal > New Terminal** from the menu) and install the Express dependency:
```bash
npm install
```

### 4. Start the Application
Run the start script to boot the backend:
```bash
npm start
```
You should see:
```text
Server is running at http://localhost:3000
```

### 5. Access the Web App
Open your web browser and navigate to:
[http://localhost:3000](http://localhost:3000)

---

## Project Structure
- `server.js` — The Node.js and Express backend app, including the API logic and database seed script.
- `public/index.html` — The styled frontend containing CSS and Javascript fetching backend API routes.
- `data/db.json` — The database file containing the stored JSON ledger. If this file doesn't exist, it is automatically re-generated on server startup with dynamic seed records relative to today's date.
- `package.json` — Manifest file defining dependencies and scripts.
