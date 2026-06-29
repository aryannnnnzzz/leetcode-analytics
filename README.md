# LeetCode Stats Dashboard

A scalable full-stack application designed to track and visualize LeetCode progress. It fetches data directly from the LeetCode GraphQL API, caches it in MongoDB, and presents it in a beautiful, glassmorphic React dashboard with Chart.js visualizations.

## Features

- **Profile & Rating Metrics**: View total problems solved, current rating, and daily streak.
- **Contest History Chart**: Visualize rating progression over time.
- **Topic Mastery Donut**: Track your strongest advanced problem topics.
- **Daily Streak Updates**: Automated background cron job running at midnight to update daily streaks based on problem-solving activity.
- **Weekly PDF Generation**: Automated service to generate a weekly performance PDF report summarizing all metrics.

---

## Prerequisites

Before you begin, ensure you have the following installed on your machine:
1. **[Node.js](https://nodejs.org/en/download/)** (v16.0 or higher)
2. **[MongoDB Community Server](https://www.mongodb.com/try/download/community)** (Make sure it is running locally on port `27017`)

---

## Installation

### 1. Clone or Open the Project
Open a terminal in the root directory of the project (`leetcode-dashboard`).

### 2. Backend Setup
The backend serves as the API layer, database connection, and automated jobs runner.

```bash
# Navigate to the backend directory
cd backend

# Install dependencies
npm install
```

### 3. Frontend Setup
The frontend is a fast React application powered by Vite.

```bash
# Navigate to the frontend directory
cd frontend

# Install dependencies
npm install
```

---

## Configuration & Environment Variables

The backend requires a few environment variables to run. A default `.env` file has already been created for you in the `backend/` folder.

If you ever need to change the MongoDB connection (e.g., using a cloud MongoDB Atlas URL), update `backend/.env`:

```env
MONGO_URI=mongodb://localhost:27017/leetcode-dashboard
PORT=5000
```

---

## Running the Application

To run the application locally, you will need to start both the backend server and the frontend development server in **two separate terminal windows**.

### Terminal 1: Start the Backend API
```bash
cd backend
node src/index.js
```
*You should see output indicating the server is running on port 5000 and MongoDB has connected successfully.*

### Terminal 2: Start the Frontend React App
```bash
cd frontend
npm run dev
```
*Vite will start the development server (usually at `http://localhost:5173`).*

---

## Usage

1. Open your browser and navigate to the URL provided by Vite (e.g., `http://localhost:5173`).
2. Enter any valid LeetCode username into the search bar.
3. The dashboard will automatically fetch fresh data, cache it in MongoDB, and display the metrics.
4. Click **"Download Weekly PDF Summary"** to generate and download a PDF report for the searched user.
