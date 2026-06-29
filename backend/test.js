const leetcodeService = require('./src/services/leetcodeService');

async function test() {
    try {
        const username = 'aryan_singh7';
        console.log(`Fetching data for ${username}...`);
        
        const [profile, contest, topics] = await Promise.all([
            leetcodeService.getUserProfile(username),
            leetcodeService.getContestHistory(username),
            leetcodeService.getTopicStats(username)
        ]);
        
        if (!profile.matchedUser) {
            console.log("User not found");
            return;
        }

        console.log("Data fetched successfully. Simulating Dashboard.jsx logic...");

        const matchedUser = profile.matchedUser || {};
        const submitStats = matchedUser.submitStats?.acSubmissionNum || [];
        
        const total = submitStats.find(s => s.difficulty === 'All')?.count || 0;
        const easy = submitStats.find(s => s.difficulty === 'Easy')?.count || 0;
        const medium = submitStats.find(s => s.difficulty === 'Medium')?.count || 0;
        const hard = submitStats.find(s => s.difficulty === 'Hard')?.count || 0;

        const user = { streak: 0 };
        const streakScore = Math.min(20, (user.streak || 0) * 1.5);
        const diffRatio = total > 0 ? ((medium + (hard * 2)) / total) : 0;
        const diffScore = Math.min(40, diffRatio * 40);
        const rating = contest.userContestRanking?.rating || 1500;
        const ratingScore = Math.min(40, Math.max(0, (rating - 1200) / 25));
        const irs = Math.round(streakScore + diffScore + ratingScore);

        const tagCounts = topics?.matchedUser?.tagProblemCounts || {};
        const allTags = [...(tagCounts.advanced || []), ...(tagCounts.intermediate || []), ...(tagCounts.fundamental || [])];
        
        const bucketMap = {
            'Dynamic Programming': 0,
            'Graphs & Trees': 0,
            'Arrays & Hashing': 0,
            'Math & Logic': 0,
            'Sorting & Searching': 0
        };

        allTags.forEach(t => {
            const name = t.tagName.toLowerCase();
            if (name.includes('dp') || name.includes('dynamic')) bucketMap['Dynamic Programming'] += t.problemsSolved;
            else if (name.includes('graph') || name.includes('tree') || name.includes('dfs') || name.includes('bfs')) bucketMap['Graphs & Trees'] += t.problemsSolved;
            else if (name.includes('array') || name.includes('hash') || name.includes('string')) bucketMap['Arrays & Hashing'] += t.problemsSolved;
            else if (name.includes('math') || name.includes('bit') || name.includes('geometry')) bucketMap['Math & Logic'] += t.problemsSolved;
            else if (name.includes('sort') || name.includes('search') || name.includes('pointer')) bucketMap['Sorting & Searching'] += t.problemsSolved;
        });

        const strongestTopic = Object.keys(bucketMap).reduce((a, b) => bucketMap[a] > bucketMap[b] ? a : b);
        const weakestTopic = Object.keys(bucketMap).reduce((a, b) => bucketMap[a] < bucketMap[b] ? a : b);

        const history = contest.userContestRankingHistory?.filter(h => h.attended) || [];
        const labels = history.map(h => h.contest.title.replace('Weekly Contest ', 'W').replace('Biweekly Contest ', 'B'));

        let calendarData = [];
        try {
            const rawCal = JSON.parse(matchedUser.submissionCalendar || '{}');
            calendarData = Object.keys(rawCal).map(timestamp => ({
                date: new Date(Number(timestamp) * 1000).toISOString().split('T')[0],
                count: rawCal[timestamp],
                level: Math.min(4, Math.ceil(rawCal[timestamp] / 2))
            }));
            calendarData.sort((a,b) => new Date(a.date) - new Date(b.date));
        } catch (e) {
            console.error("Heatmap parse error", e);
        }

        if (matchedUser.badges) {
            matchedUser.badges.map(badge => {
                if (badge.icon) {
                    const iconUrl = badge.icon.startsWith('http') ? badge.icon : `https://leetcode.com${badge.icon}`;
                }
            });
        }

        console.log("All parsing succeeded without crashing!");

    } catch (e) {
        console.error("CRASHED:", e);
    }
}
test();
