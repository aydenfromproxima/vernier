# Vernier — AI Smart Measurement System

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-Backend-000000?style=flat&logo=flask&logoColor=white)
![React](https://img.shields.io/badge/React-19%20%2B%20Vite%20%2B%20Tailwind-61DAFB?style=flat&logo=react&logoColor=black)
![OpenCV](https://img.shields.io/badge/OpenCV-Headless-5C3EE8?style=flat&logo=opencv&logoColor=white)
![YOLO11](https://img.shields.io/badge/AI-FastSAM%20%2B%20YOLO11-FF6F00?style=flat)
![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas%20Cloud-47A248?style=flat&logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat&logo=docker&logoColor=white)

A full-stack, mobile-responsive computer vision web application that measures real-world 2D object dimensions (width, height, and surface area) from any standard smartphone or laptop camera—without requiring LiDAR hardware.

---

## Key Features

- **Precision 2D Measurement:** Uses an everyday reference object (Credit/Debit Card, ₹100 / ₹500 Notes, A4 Paper, 15 cm Ruler, or Custom dimensions) with **FastSAM-s** segmentation and **Guarded 4-Point Homography** perspective correction for accurate real-world dimensions—even on tilted photos.
- **Object Classification:** Automatically identifies measured objects using **YOLO11s-seg**.
- **Unit Switcher & Volume Calculator:** Convert measurements on the fly between `cm`, `mm`, and `in`, view computed **Surface Area**, and enter an optional manual thickness to calculate **Approx. Volume**.
- **One-Click Quick Demo:** Built-in sample photos (`Credit Card` and `₹500 Note` references) for instant testing without needing a live camera setup.
- **Live Camera, Batch Upload & Swap:** Capture directly from a desktop or phone camera, upload multiple photos at once, download annotated scans, or swap Reference and Target objects in one click.
- **Private Cloud History & CSV Export:** Secure JWT-based Signup/Login (`werkzeug.security` salted password hashing, 7-day HS256 tokens) backed by **MongoDB Atlas** with strictly isolated per-user `/history`, local IST timestamps, and one-click `.csv` export.
- **Mobile-First UI & Smooth Transitions:** Responsive slide-in mobile navigation drawer, smooth page-to-page entrance animations, favicon branding, and a circular light/dark theme ripple powered by the View Transitions API.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS, Lucide Icons |
| **Backend** | Python 3.11, Flask, Flask-CORS, Gunicorn, PyJWT, Werkzeug |
| **Computer Vision & AI** | OpenCV (`opencv-python-headless`), NumPy, Pillow, FastSAM (`FastSAM-s.pt`), YOLO11 (`yolo11s-seg.pt`) |
| **Database** | MongoDB Atlas (`pymongo`) |
| **Containerization & Hosting** | Docker (2+ GB RAM container hosts) & Vercel (Frontend) |

---

## Prerequisites

- **Python** 3.10 or higher
- **Node.js** 18 or higher & `npm`
- **MongoDB Atlas** account (free M0 tier) or a local MongoDB instance

---

## Local Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/your-username/vernier.git
cd vernier
```

### 2. Backend Setup (Flask + AI Models)

```bash
# Create and activate virtual environment
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

Create a `.env` file in the **project root**:

```env
MONGO_URI=mongodb+srv://<db_user>:<db_password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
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

### 4. Testing on Your Phone (QR Code & HTTPS)

- **Same Wi-Fi (UI preview):** Run `npm run dev -- --host` inside `frontend/` (optionally with `vite-plugin-qrcode`).
- **Live Phone Camera (HTTPS required):** Mobile browsers block `getUserMedia` camera access on plain `http://192.168.x.x`. Use an instant HTTPS QR tunnel such as Pinggy while Vite is running:

```bash
ssh -p 443 -R0:localhost:5173 qr@free.pinggy.io
```

---

## Current Limitations & Engineering Decisions

- **No Automatic Monocular 3D Depth:** Monocular depth models (`Depth-Anything-V2`) predict relative depth rather than true metric centimetres and overestimated thin objects during testing. Disabled in production to preserve measurement accuracy and cut RAM usage; replaced with an optional manual thickness input for exact volume calculation.
- **24/7 Cloud Backend Hosting Deferred:** PyTorch + FastSAM-s + YOLO11s-seg require ~1.5–2 GB of RAM, exceeding free PaaS memory limits (512 MB) while Docker Spaces now require paid tiers. The backend is fully Dockerized and ready to deploy on any 2+ GB RAM container host (e.g., Azure / DigitalOcean via GitHub Student Pack), while **MongoDB Atlas** runs live 24/7 in the cloud.

---

## Deployment (Docker & Vercel)

### Backend (Docker — Any 2+ GB RAM Cloud Host)

1. Use the included `Dockerfile` (non-root user, Gunicorn on port `7860`) and `.dockerignore`.
2. Configure environment secrets: `MONGO_URI` and `JWT_SECRET`.
3. Whitelist the cloud server IP (or `0.0.0.0/0`) under **MongoDB Atlas → Network Access**.

### Frontend (Vercel)

1. Import the repository on Vercel and set the **Root Directory** to `frontend`.
2. Add the environment variable:

```env
VITE_API_URL=https://<your-deployed-backend-url>
```

3. Deploy.

---

## Environment Variables

| Variable | Description | Required | Default |
| :--- | :--- | :---: | :--- |
| `MONGO_URI` | MongoDB Atlas or local connection string | Yes | `mongodb://localhost:27017/vernier` |
| `JWT_SECRET` | Secret key for signing HS256 JWT tokens | Yes | `vernier-dev-secret` |
| `VITE_API_URL` | Deployed Flask backend URL (Frontend) | Production | `""` (local proxy) |

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/measure` | Optional | Measure object dimensions (`image`, `mode`, `reference_width_cm`, `reference_height_cm`, `swap_ref`) |
| `POST` | `/classify` | No | Run YOLO11 object classification on a base64 image |
| `GET` | `/history` | Required | Fetch recent measurements strictly isolated to the authenticated user |
| `POST` | `/signup` | No | Register a new user and return a 7-day JWT token |
| `POST` | `/login` | No | Authenticate user and return a 7-day JWT token |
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
│   └── db.py                   # MongoDB Atlas queries & user management
├── Dockerfile                  # Production container (Gunicorn on port 7860)
├── .dockerignore
├── .gitignore
├── requirements.txt
└── README.md
```

---

## Future Roadmap

- **Context-Aware Dish & Calorie Counter:** Combine calibrated visual portion volume with 2–3 quick user context taps (dish name, homemade vs. hostel mess vs. restaurant, oil/ghee level) and Indian nutritional databases (IFCT/NIN) for realistic calorie and macro estimates without a kitchen scale.
- **True Metric 3D Depth & Weight Estimation:** Multi-angle stereo capture and ARCore/ARKit plane fusion for reliable 3D sizing and density-based weight estimation.
- **Native Mobile App (Offline-First):** Android/iOS build using quantized ONNX / TensorFlow Lite models for zero-latency on-device inference.
- **E-Commerce Packaging Suite:** Automated volumetric weight (`L × B × H / 5000`) and dispute-proof scan logs for Indian D2C sellers.

---

## Team

- **Tej Pratap Arya** — AI Pipeline & Full-Stack Architecture
- **Arkshi Sharma** — Product Vision, Research & Experience

*Developed at Shoolini University.*

---

## License

This project is open-source.
