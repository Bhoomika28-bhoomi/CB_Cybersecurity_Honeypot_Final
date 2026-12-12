# Citris Banking — Low-Interaction Honeypot & Real-Time Attack Detection

**Project Title:** Low-Interaction Honeypot for Real-Time Attack Detection and Security Event Logging in Financial Infrastructure  
**Stack:** React + TypeScript + Tailwind CSS + Recharts + Vite | Node.js + Express.js + TypeScript | JSON Database (`backend/data/db.json`)

---

## Key Features Integrated

1. **Preserved Citris Banking Core:** Customer dashboard, transfers, bill payments, debit card controls, analytics, support, complaints, and Citris AI/FAQ assistant.
2. **Synthetic Banking Dataset (20 Fictional Customers):** Pre-seeded synthetic customers (`CIT100001`–`CIT100020`) with opening balances, consistent transaction histories (Salary Credit, UPI, ATM Withdrawal, Online Shopping, Transfer, Utilities, Deposit, Withdrawal), and idempotent seeding with automatic pre-migration backup.
3. **Enhanced Admin Console:** Customer CRUD, status controls (Active / Inactive / Suspended), password reset links, synthetic transaction management, deposit/withdrawal totals, banking analytics, and suspicious login monitoring.
4. **Cybersecurity Center (`/admin/security`):** Dark-navy SOC dashboard with KPI cards, attack trend charts, category & severity distribution, source IP / GeoIP telemetry, event filtering, incident investigation history, and configurable detection thresholds.
5. **Low-Interaction Honeypot (`/honeypot/login`):** Isolated mock banking login portal + emulated SSH (22), FTP (21), and Telnet (23) decoy service banners. Never executes payloads or OS commands, and **never stores raw submitted passwords**.
6. **Real-Time Admin Alert Popup:** Instant Server-Sent Events (SSE) + polling alert popup on all admin pages with severity color coding (`HIGH` red, `MEDIUM` yellow, `LOW` blue) and **View Incident**, **Acknowledge**, **Investigate**, and **Resolve** actions.
7. **Attack Simulation Lab (`/admin/attack-lab`):** Controlled educational attack simulator for Brute Force, Port Scanning, Suspicious Login, Unauthorized Access, Suspicious Payload, and Full End-to-End Attack Demonstration.

---

## Step-by-Step VS Code Setup & Running Instructions (Windows)

### 1. Extract the ZIP
1. Download `CB_Cybersecurity_Honeypot_Final.zip`.
2. Right-click the ZIP file and select **Extract All...** (e.g., to `C:\Projects\CB_Cybersecurity_Honeypot_Final`).

### 2. Open the Folder in VS Code
1. Open **Visual Studio Code**.
2. Click **File → Open Folder...** and select the extracted `CB_Cybersecurity_Honeypot_Final` folder.
3. Open the VS Code integrated terminal using **Ctrl + `** (or **Terminal → New Terminal**).

### 3. Install Node.js Dependencies
Make sure **Node.js 18+** is installed (`node -v`). Then run:
```powershell
npm run install:all
```

### 4. Configure Environment Variables
1. Copy `.env.example` to `.env` in the project root:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Open `.env` and set your local demonstration values:
   - `JWT_SECRET`: Generate a random string using:
     ```powershell
     node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
     ```
   - `ADMIN_EMAIL`: e.g. `admin@citrisbank.local`
   - `ADMIN_PASSWORD`: A strong password (12+ characters with letters and numbers), e.g. `CitrisAdmin#2026`
3. Save `.env`. *(Note: Once the admin account is created on first start, you may remove `ADMIN_PASSWORD` from `.env`.)*

### 5. Initialize / Seed the JSON Database
The repository includes a pre-seeded synthetic dataset in `backend/data/db.json`. To verify or re-run the idempotent seeding script (it backs up `db.json` first and never duplicates or overwrites existing records):
```powershell
npm run seed
```
*(All 20 synthetic customers also have a demonstration password `DemoUser@2026` hashed with bcrypt if you wish to test Customer Login at `http://localhost:5173/login`, e.g. `aarav.deshmukh@citris-demo.in`.)*

### 6. Start the Backend (Port 4000)
In Terminal 1:
```powershell
npm run dev:backend
```
Wait until you see: `Citris Banking API on http://localhost:4000`.

### 7. Start the Frontend (Port 5173)
In Terminal 2:
```powershell
npm run dev:frontend
```
*(Alternatively, you can run both together from one terminal with `npm run dev`.)*

### 8. Log In as Administrator
1. Open your browser to **`http://localhost:5173/admin/login`**.
2. Sign in using the `ADMIN_EMAIL` and `ADMIN_PASSWORD` you configured in `.env`.

### 9. Access the Cybersecurity Center
1. In the left sidebar, click **Cybersecurity Center** (`http://localhost:5173/admin/security`).
2. Review KPIs, attack trends, severity/category charts, live security events, honeypot telemetry, and configurable detection thresholds.
3. To test the public decoy portal directly, open **`http://localhost:5173/honeypot/login`** in a new tab and submit dummy credentials (never real passwords).

### 10. Open the Attack Simulation Lab
In the admin sidebar, click **Attack Simulation Lab** (`http://localhost:5173/admin/attack-lab`).

### 11. Demonstrate Simulated Attacks (For Project Review)
1. Click **Simulate Brute Force Attack**, **Simulate Port Scanning**, **Simulate Suspicious Login**, **Simulate Unauthorized Access**, **Simulate Suspicious Payload**, or **Run Complete Attack Demonstration**.
2. Watch the **End-to-End Detection Pipeline** light up (`Attacker Simulation → Honeypot Endpoint → Detection Engine → Event Logger → Admin Alert Popup → Security Dashboard`).
3. Observe the **CRITICAL SECURITY ALERT** popup appear immediately in the bottom-right corner without refreshing the page.
4. Click **Acknowledge**, **Investigate**, **View Incident**, or **Resolve** on the popup and verify the state updates in **Cybersecurity Center**.
5. To demonstrate live Admin Login Attack Detection outside the lab, open an incognito window to `http://localhost:5173/admin/login` and enter an incorrect password 3+ times — your active admin session will receive a real-time **CRITICAL SECURITY ALERT** popup!

### 12. Verify Alerts Are Saved in `db.json`
1. Open `backend/data/db.json` in VS Code (or check the **Cybersecurity Center** after restarting the backend).
2. Confirm that `securityEvents`, `securityAlerts`, `honeypotEvents`, and `simulationHistory` persist across server restarts, and confirm that no raw passwords appear anywhere in `db.json`.

---

## Build Verification
```powershell
npm run build
```
