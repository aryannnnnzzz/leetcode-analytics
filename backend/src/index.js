const express = require('express');
const cors = require('cors');
const connectDB = require('./db');
const userRoutes = require('./routes/userRoutes');
const startCronJobs = require('./jobs/cron');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/user', userRoutes);

// Start Background Jobs
startCronJobs();

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
