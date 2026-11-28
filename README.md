# Vernier — AI Smart Measurement System

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=flat&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-Backend-000000?style=flat&logo=flask&logoColor=white)
![React](https://img.shields.io/badge/React-Vite%20%2B%20Tailwind-61DAFB?style=flat&logo=react&logoColor=black)
![OpenCV](https://img.shields.io/badge/OpenCV-Computer%20Vision-5C3EE8?style=flat&logo=opencv&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?style=flat&logo=mongodb&logoColor=white)

A full-stack computer vision web application for measuring real-world object dimensions (width, height, and 3D depth) from photos or live camera feeds using a reference object.

---

## Key Features

- **Mode 1 — Reference Object Measurement (Stable):** Uses a known reference object (Credit Card, Indian Currency Notes, A4 Paper, Rulers, or Custom dimensions) with **FastSAM-s** segmentation and **Guarded Homography** perspective warping for high-accuracy 2D measurements.
- **3D Depth Estimation:** Integrates **Depth-Anything-V2** and cuboid edge detection to estimate object thickness/depth alongside 2D dimensions.
- **Mode 2 — No-Reference Mode (Beta):** Experimental reference-free measurement pipeline (under development).
- **Object Classification:** Automatically identifies measured objects using **YOLO11-seg**.
- **Live Camera & Multi-Photo Upload:** Supports real-time quad detection overlays via browser webcam (`OpenCV.js`) as well as single or batch image uploads.
- **Swap Ref & Target:** One-click swap if the reference and target objects are ever reversed.
- **Analytics Dashboard & CSV Export:** Log actual ruler measurements to calculate real-world accuracy, track performance across CV pipeline versions, and export measurement history to `.csv`.
- **User Authentication:** Secure JWT-based Signup/Login with hashed passwords (`werkzeug.security`) and per-user isolated measurement history.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, OpenCV.js, Lucide Icons |
| **Backend** | Python, Flask, Flask-CORS, PyJWT, Werkzeug |
| **Computer Vision & AI** | OpenCV, NumPy, FastSAM (`FastSAM-s.pt`), YOLO11 (`yolo11s-seg.pt`), Depth-Anything-V2 |
| **Database** | MongoDB (`pymongo`) |

---

## Prerequisites

- **Python** 3.10 or higher
- **Node.js** 18 or higher & `npm`
- **MongoDB** (Local instance or MongoDB Atlas URI)

---

## Installation & Setup

### 1. Clone the repository

```bash
git clone [https://github.com/your-username/vernier.git](https://github.com/your-username/vernier.git)
cd vernier
```

### 2. Backend Setup (Flask + AI Models)

```bash
# Create and activate virtual environment
python -m venv venv

# Windows (PowerShell)
venv\Scripts\Activate.ps1

# macOS / Linux
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

Create a `.env` file in the project root (or `server/.env`):

```env
MONGO_URI=mongodb://localhost:27017/vernier
JWT_SECRET=your_super_secret_key_here
```

Start the Flask server:

```bash
python server/app.py
```

> **Note:** On the first run, `FastSAM-s.pt`, `yolo11s-seg.pt`, and `Depth-Anything-V2` weights will download automatically.

### 3. Frontend Setup (React + Vite)

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173` (proxied to Flask at `http://localhost:5000`).

---

## Environment Variables

| Variable | Description | Required | Default |
| :--- | :--- | :---: | :--- |
| `MONGO_URI` | MongoDB connection string | Yes | — |
| `JWT_SECRET` | Secret key for signing HS256 JWT tokens | Yes | `vernier-dev-secret` |
| `PORT` | Port for the Flask backend | No | `5000` |

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/measure` | Measure object dimensions (`image`, `mode`, `reference_width_cm`, `reference_height_cm`, `swap_ref`) |
| `POST` | `/classify` | Run YOLO11 object classification on a base64 image |
| `POST` | `/feedback` | Log ground-truth ruler dimensions and compute accuracy % |
| `GET` | `/history` | Fetch recent measurements for the authenticated user |
| `GET` | `/stats` | Fetch aggregated accuracy stats by pipeline version |
| `POST` | `/signup` | Register a new user and return a JWT token |
| `POST` | `/login` | Authenticate user and return a JWT token |
| `GET` | `/me` | Verify JWT token and return current user profile |

---

## Project Structure

```
vernier/
├── frontend/
│   ├── src/
│   │   ├── assets/             # Logos and static assets
│   │   ├── lib/                # OpenCV.js hook & live quad detector
│   │   ├── App.jsx             # Navigation, theme toggle & auth state
│   │   ├── Auth.jsx            # Login & Signup UI
│   │   ├── Camera.jsx          # Live camera, upload, results & swap UI
│   │   ├── Dashboard.jsx       # Analytics, history table & CSV export
│   │   └── Home.jsx            # Landing page
│   ├── vite.config.js          # Dev server & Flask API proxy
│   └── package.json
├── server/
│   ├── measurement/
│   │   ├── reference.py        # FastSAM segmentation + Guarded Homography
│   │   ├── depth_3d.py         # Depth-Anything-V2 + cuboid edge estimation
│   │   └── imu.py              # Mode 2 (Beta): IMU + visual odometry
│   ├── app.py                  # Flask API routes & JWT auth
│   └── db.py                   # MongoDB queries & user management
├── requirements.txt
├── .env
└── README.md
```

---

## License

This project is open-source.
