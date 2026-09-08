# Vernier - AI Smart Site Measurement System

A dual-mode measurement system that uses:
- **Mode 1 (Stable)**: Reference object + perspective warping for 95%+ accuracy
- **Mode 2 (Beta)**: IMU + visual odometry (under development)

## Features
- Measure objects using a credit card as reference
- Object classification using MobileNetV2
- Calorie/nutrition lookup via USDA database

## Setup
```bash
pip install -r requirements.txt
python server/app.py