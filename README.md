# Vernier — AI Smart Measurement System

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-Backend-000000?style=flat&logo=flask&logoColor=white)
![React](https://img.shields.io/badge/React-Vite%20%2B%20Tailwind-61DAFB?style=flat&logo=react&logoColor=black)
![OpenCV](https://img.shields.io/badge/OpenCV-Computer%20Vision-5C3EE8?style=flat&logo=opencv&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?style=flat&logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat&logo=docker&logoColor=white)

A full-stack, mobile-responsive computer vision web application that measures real-world object dimensions from a single photo or live camera feed using everyday reference objects.

---

## Key Features

- **Precision 2D Measurement:** Uses a known reference object (Credit/Debit Card, ₹100 / ₹500 Notes, A4 Paper, 15 cm Ruler, or Custom dimensions) with **FastSAM-s** segmentation and **Guarded Homography** perspective correction for accurate real-world dimensions—even on tilted photos.
- **Object Classification:** Automatically identifies measured objects using **YOLO11-seg**.
- **Unit Switcher & Volume Calculator:** Convert measurements on the fly between `cm`, `mm`, and `in`, view computed **Surface Area**, and enter an optional thickness to calculate **Approx. Volume**.
- **One-Click Quick Demo:** Built-in sample photos (`Credit Card` and `₹500 Note` references) for instant testing without needing a live camera setup.
- **Live Camera, Batch Upload & Swap:** Capture directly from a desktop or phone camera, upload multiple photos at once, download annotated scans, or swap Reference and Target objects in one click.
- **Private Measurement History & CSV Export:** Secure JWT-based Signup/Login (`werkzeug.security` password hashing) with per-user isolated history in local system time and one-click `.csv` export.
- **Mobile-First UI & Smooth Transitions:** Responsive slide-in mobile navigation drawer, smooth page transitions, and circular light/dark theme toggle powered by the View Transitions API.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, Lucide Icons |
| **Backend** | Python, Flask, Flask-CORS, Gunicorn, PyJWT |
| **Computer Vision & AI** | OpenCV (`opencv-python-headless`), NumPy, FastSAM (`FastSAM-s.pt`), YOLO11 (`yolo11s-seg.pt`) |
| **Database** | MongoDB (`pymongo`) |
| **Deployment** | Docker (Hugging Face Spaces) & Vercel |

---

## Prerequisites

- **Python** 3.10 or higher
- **Node.js** 18 or higher & `npm`
- **MongoDB** (Local instance or MongoDB Atlas URI)

---

## Local Installation & Setup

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

> **Note:** On the first run, `FastSAM-s.pt` and `yolo11s-seg.pt` weights will download automatically.

### 3. Frontend Setup (React + Vite)

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173` (proxied to Flask at `http://localhost:5000`).

---

## Deployment

### Backend (Hugging Face Spaces — Docker)

1. Create a new **Docker** Space (CPU basic, 16 GB RAM).
2. Push `Dockerfile`, `.dockerignore`, `requirements.txt`, and the `server/` directory.
3. Add `MONGO_URI` and `JWT_SECRET` under **Settings → Variables and secrets**.

### Frontend (Vercel)

1. Import the repository on Vercel and set the **Root Directory** to `frontend`.
2. Add the environment variable:

```env
VITE_API_URL=https://<your-hf-username>-vernier-api.hf.space
```

3. Deploy.

---

## Environment Variables

| Variable | Description | Required | Default |
| :--- | :--- | :---: | :--- |
| `MONGO_URI` | MongoDB connection string | Yes | — |
| `JWT_SECRET` | Secret key for signing HS256 JWT tokens | Yes | `vernier-dev-secret` |
| `VITE_API_URL` | Deployed Flask backend URL (Frontend) | Production | `""` (local proxy) |

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/measure` | Optional | Measure object dimensions (`image`, `mode`, `reference_width_cm`, `reference_height_cm`, `swap_ref`) |
| `POST` | `/classify` | No | Run YOLO11 object classification on a base64 image |
| `GET` | `/history` | Required | Fetch recent measurements for the authenticated user |
| `POST` | `/signup` | No | Register a new user and return a JWT token |
| `POST` | `/login` | No | Authenticate user and return a JWT token |
| `GET` | `/me` | Required | Verify JWT token and return current user profile |

---

## Project Structure

```text
vernier/
├── frontend/
│   ├── public/
│   │   ├── samples/            # Quick Demo sample photos
│   │   └── favicon.png         # Browser tab icon
│   ├── src/
│   │   ├── assets/             # Light & dark logos
│   │   ├── About.jsx           # Team & contact page
│   │   ├── App.jsx             # Responsive navbar, side drawer & theme transitions
│   │   ├── Auth.jsx            # Login & Signup UI
│   │   ├── Camera.jsx          # Camera, upload, Quick Demo, unit switcher & results
│   │   ├── config.js           # API_URL configuration
│   │   ├── Dashboard.jsx       # Private measurement history & CSV export
│   │   ├── Home.jsx            # Landing page
│   │   └── index.css           # Tailwind & custom transition keyframes
│   ├── vite.config.js          # Dev server & Flask API proxy
│   └── package.json
├── server/
│   ├── measurement/
│   │   └── reference.py        # FastSAM segmentation + Guarded Homography
│   ├── app.py                  # Flask API routes & JWT auth
│   └── db.py                   # MongoDB queries & user management
├── Dockerfile                  # Production container (Gunicorn on port 7860)
├── .dockerignore
├── requirements.txt
└── README.md
```

---

## Team

- **Tej Pratap Arya** — AI Pipeline & Full-Stack Architecture
- **Arkshi Sharma** — Product Vision, Research & Experience

---

## License

This project is open-source.
