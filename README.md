# Soil Monitoring Dashboard

A full-stack IoT soil monitoring dashboard that collects NPK, temperature, and humidity readings from Arduino/ESP8266 devices and turns them into crop recommendations, fertilizer advice, soil health scoring, and admin reports.

This project is designed for a hackathon/demo environment, but the architecture follows a real full-stack flow: device data ingestion, database storage, role-based login, dashboard visualization, and decision support.

## Features

### User Dashboard

- View latest Nitrogen, Phosphorus, and Potassium readings
- View latest temperature and humidity readings
- See NPK status badges: `Ideal`, `Needs Attention`, `Critical`
- See last 10 NPK readings in a Recharts line chart
- Get fertilizer recommendations based on low nutrients
- Get suitable crop recommendations from hardcoded crop ranges
- View Soil Health Score out of 100
- View recovery plan and recheck timeline
- Use Soil Assistant chatbot for soil condition, crop, fertilizer, trend, and recovery questions
- Auto-refreshes readings every 5 seconds

### Admin Dashboard

- View all collected samples from all users/devices
- See user name, device ID, NPK, temperature, humidity, and collection date/time
- Filter records by user and date range
- Export readings as CSV
- View summary cards:
  - samples today
  - average N/P/K
  - active devices

### IoT Flow

- Arduino reads or simulates NPK, temperature, and humidity values
- Arduino sends values to ESP8266 using serial communication
- ESP8266 sends readings to Express backend using HTTP POST
- Backend stores readings in MongoDB
- Frontend displays readings for the logged-in user

## Tech Stack

### Frontend

- React
- Vite
- Tailwind CSS
- Recharts
- React Router
- Axios

### Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT authentication
- bcrypt password hashing

### Hardware

- Arduino UNO
- ESP8266 / NodeMCU
- NPK sensor using RS485/Modbus
- DHT22 temperature and humidity sensor
- I2C LCD displays

## Project Structure

```text
project/
  backend/
    middleware/
      auth.js
    models/
      User.js
      Reading.js
    routes/
      auth.js
      chat.js
      data.js
      users.js
    seed.js
    seedDummy.js
    server.js
    package.json

  frontend/
    src/
      api/
        axios.js
      components/
        NPKCard.jsx
        RecommendationCard.jsx
        SampleTable.jsx
        SoilChatbot.jsx
        SoilHealthPlan.jsx
      pages/
        AdminDashboard.jsx
        Login.jsx
        UserDashboard.jsx
      utils/
        recommendations.js
      App.jsx
      main.jsx
      styles.css
    vite.config.js
    package.json

  README.md
```

## Environment Variables

### Backend

Create `backend/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/soil_monitor
JWT_SECRET=replace_with_a_long_random_secret
INGEST_API_KEY=replace_with_shared_esp_secret
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin12345
```

For MongoDB Atlas, use:

```env
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/soil_monitor?retryWrites=true&w=majority
```

### Frontend

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

## Installation and Setup

### 1. Install Backend

```bash
cd backend
npm install
```

On Windows PowerShell, if `npm` is blocked by execution policy, use:

```bash
npm.cmd install
```

### 2. Seed Admin Account

```bash
npm run seed
```

This creates the admin account using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `backend/.env`.

### 3. Add Dummy Demo Data

```bash
npm run seed:dummy
```

This creates demo users and sample readings.

Demo user logins:

```text
rahul@example.com / rahul123 / DEVICE-001
ananya@example.com / ananya123 / DEVICE-002
kiran@example.com / kiran123 / DEVICE-003
tester1@example.com / tester123 / 7
```

Default admin login:

```text
admin@example.com / admin12345
```

The actual admin credentials depend on your `backend/.env`.

### 4. Start Backend

```bash
npm run dev
```

Backend runs on:

```text
http://localhost:5000
```

### 5. Install Frontend

Open a new terminal:

```bash
cd frontend
npm install
```

### 6. Start Frontend

```bash
npm run dev
```

Frontend runs on:

```text
http://localhost:5173
```

## API Endpoints

### Auth

```text
POST /api/auth/register
POST /api/auth/login
```

### Sensor Data

```text
POST /api/data/ingest
GET  /api/data/mine
GET  /api/data/all
```

### Users

```text
GET /api/users
```

### Soil Assistant

```text
POST /api/chat
```

## Data Ingest Format

ESP8266 sends data to:

```text
POST http://localhost:5000/api/data/ingest
```

Headers:

```text
Content-Type: application/json
x-api-key: your_ingest_api_key
```

Body:

```json
{
  "deviceId": "7",
  "N": 72,
  "P": 40,
  "K": 55,
  "temperature": 30.2,
  "humidity": 66.5
}
```

Optional demo timestamp:

```json
{
  "deviceId": "7",
  "N": 72,
  "P": 40,
  "K": 55,
  "temperature": 30.2,
  "humidity": 66.5,
  "timestamp": "2026-05-13T10:00:00.000+05:30"
}
```

## Test Ingest Request

Register or seed a user with `deviceId` set to `7`, then run:

```bash
curl -X POST http://localhost:5000/api/data/ingest \
  -H "Content-Type: application/json" \
  -H "x-api-key: replace_with_shared_esp_secret" \
  -d "{\"deviceId\":\"7\",\"N\":72,\"P\":40,\"K\":55,\"temperature\":30.2,\"humidity\":66.5}"
```

## Recommendation Logic

The app uses hardcoded nutrient ranges for crops.

```text
wheat:     N 40-80,   P 20-40, K 20-40
rice:      N 80-120,  P 40-60, K 40-60
maize:     N 80-100,  P 40-60, K 30-50
sugarcane: N 100-150, P 50-80, K 80-120
cotton:    N 60-100,  P 30-50, K 30-60
soybean:   N 20-40,   P 40-60, K 20-40
```

Each crop gets a score out of 3:

```text
N in range = 1 point
P in range = 1 point
K in range = 1 point
```

The dashboard recommends the top 2-3 crops.

Fertilizer logic:

```text
Low N -> Urea or Ammonium Nitrate
Low P -> DAP or Single Superphosphate
Low K -> Muriate of Potash (MOP)
```

## Soil Health Score

The Soil Health Score is calculated out of 100:

```text
Nitrogen condition:    30 points
Phosphorus condition:  30 points
Potassium condition:   30 points
Temperature/Humidity:  10 points
```

Status labels:

```text
85-100: Excellent
70-84:  Recovering
50-69:  Needs Attention
0-49:   Critical
```

The dashboard also shows a recovery plan and recheck timeline.

## Soil Assistant

The Soil Assistant is available only for logged-in users.

It uses the user's latest readings and responds based on keywords:

```text
crop / suitable       -> suitable crop advice
fertilizer / add      -> fertilizer recommendation
trend / change        -> NPK trend analysis
temperature / humidity -> climate condition
score / recovery / plan -> soil health recovery plan
```

## Arduino + ESP8266 Demo Flow

For the TESTER1 demo:

```text
User: tester1@example.com
Password: tester123
Device ID: 7
```

Arduino should send serial data to ESP8266 in CSV format:

```text
N,P,K,temperature,humidity
```

Example:

```text
72,40,55,30.2,66.5
```

ESP8266 converts this CSV into JSON and posts it to:

```text
/api/data/ingest
```

Important matching values:

```text
ESP DEVICE_ID = 7
backend INGEST_API_KEY = ESP API_KEY
```

## Deployment

### Backend

Deploy `backend/` on Render or Railway.

Set environment variables:

```text
PORT
MONGODB_URI
JWT_SECRET
INGEST_API_KEY
ADMIN_NAME
ADMIN_EMAIL
ADMIN_PASSWORD
```

### Frontend

Deploy `frontend/` on Vercel.

Set:

```env
VITE_API_URL=https://your-backend-url/api
```

### Database

Use MongoDB Atlas free tier and set the Atlas URI in `MONGODB_URI`.

## Common Issues

### ESP data not showing on dashboard

Check:

- backend is running
- frontend `VITE_API_URL` points to backend
- ESP `SERVER_URL` uses laptop IP, not `localhost`
- ESP `API_KEY` matches backend `INGEST_API_KEY`
- ESP `DEVICE_ID` matches the logged-in user's `deviceId`

### MongoDB Atlas connection failed

Check:

- username/password in Mongo URI
- current IP is allowed in Atlas Network Access
- database user has read/write permission

### PowerShell blocks npm

Use:

```bash
npm.cmd install
npm.cmd run dev
```

## Future Improvements

- Add real weather API integration
- Add ML-based crop recommendation
- Add disease/pest warning based on humidity and temperature
- Add device online/offline status
- Add PDF report export
- Add real-time WebSocket updates

## License

This project is for learning, demonstration, and hackathon use.

