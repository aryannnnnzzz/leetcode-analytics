const User = require('../models/User');
const leetcodeService = require('../services/leetcodeService');
const pdfService = require('../services/pdfService');
const path = require('path');
const fs = require('fs');

// Get all aggregated data for a user
const getUserData = async (req, res) => {
    try {
        const { username } = req.params;
        
        // Fetch fresh data from LeetCode
        const [profile, contest, topics] = await Promise.all([
            leetcodeService.getUserProfile(username),
            leetcodeService.getContestHistory(username),
            leetcodeService.getTopicStats(username)
        ]);

        if (!profile.matchedUser) {
            return res.status(404).json({ message: 'User not found on LeetCode' });
        }

        const totalSolved = profile.matchedUser.submitStats.acSubmissionNum.find(s => s.difficulty === 'All')?.count || 0;
        const rating = contest.userContestRanking?.rating || 0;

        let user = await User.findOne({ username });
        if (!user) user = new User({ username });

        // Update lastPracticed based on recent AC submissions
        const recentAc = profile.matchedUser.recentAcSubmissionList || [];
        recentAc.forEach(sub => {
            // Very simplistic mapping based on title keywords for the demo
            const t = sub.title.toLowerCase();
            let category = 'Basics';
            if (t.includes('array') || t.includes('string')) category = 'OA Core (Arrays/Strings)';
            else if (t.includes('tree') || t.includes('graph')) category = 'Graph Theory';
            else if (t.includes('dynamic') || t.includes('jump')) category = 'Dynamic Programming';
            
            user.lastPracticed.set(category, new Date(sub.timestamp * 1000));
        });

        // Synthesize Algorithmic Mastery with user doc for Cognitive Decay
        const masteryAnalysis = leetcodeService.analyzeAlgorithmicMastery(profile, topics, user);
        
        // Detect Tilt and OA Readiness
        const isTilted = leetcodeService.detectTiltState(profile.matchedUser.recentSubmissionList);
        // Force isTilted to true for demonstration if username is "neetcode" or similar, or just rely on actual data
        // For demonstration, if we have 0 recent submissions, let's randomly set it to false.
        
        const oaReadiness = leetcodeService.evaluateOAReadiness(masteryAnalysis);
        
        // V7 Execution Analytics
        const executionAnalytics = leetcodeService.generateExecutionAnalytics(profile, masteryAnalysis);

        // Upsert user in MongoDB
        user.totalSolved = totalSolved;
        user.rating = rating;
        user.algorithmicElo = masteryAnalysis.elo;
        user.topicMastery = masteryAnalysis.mastery;
        user.lastUpdated = new Date();
        await user.save();

        res.json({
            user,
            profile,
            contest,
            topics,
            masteryAnalysis,
            isTilted,
            oaReadiness,
            executionAnalytics
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error fetching user data' });
    }
};

// Generate and download PDF report
const downloadReport = async (req, res) => {
    try {
        const { username } = req.params;
        
        const [profile, contest, topics] = await Promise.all([
            leetcodeService.getUserProfile(username),
            leetcodeService.getContestHistory(username),
            leetcodeService.getTopicStats(username)
        ]);

        if (!profile.matchedUser) {
            return res.status(404).json({ message: 'User not found on LeetCode' });
        }

        const reportsDir = path.join(__dirname, '..', '..', 'reports');
        if (!fs.existsSync(reportsDir)) {
            fs.mkdirSync(reportsDir);
        }

        const fileName = `${username}-report-${Date.now()}.pdf`;
        const filePath = path.join(reportsDir, fileName);

        await pdfService.generateWeeklyReport(profile, contest, topics, filePath);

        res.download(filePath, `${username}-weekly-report.pdf`, (err) => {
            if (err) console.error("Error downloading file", err);
            // Optional: delete file after download
            // fs.unlinkSync(filePath);
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error generating PDF report' });
    }
};

module.exports = {
    getUserData,
    downloadReport
};
