const axios = require('axios');

const LEETCODE_API_ENDPOINT = 'https://leetcode.com/graphql';

const getUserProfile = async (username) => {
    const query = `
    query getUserProfile($username: String!) {
        allQuestionsCount {
            difficulty
            count
        }
        matchedUser(username: $username) {
            username
            githubUrl
            twitterUrl
            linkedinUrl
            submissionCalendar
            profile {
                realName
                userAvatar
                ranking
                reputation
            }
            badges {
                id
                displayName
                icon
                creationDate
            }
            languageProblemCount {
                languageName
                problemsSolved
            }
            submitStats: submitStatsGlobal {
                acSubmissionNum {
                    difficulty
                    count
                    submissions
                }
            }
        }
        recentAcSubmissionList(username: $username, limit: 15) {
            id
            title
            titleSlug
            timestamp
        }
        recentSubmissionList(username: $username, limit: 20) {
            id
            title
            titleSlug
            timestamp
            statusDisplay
        }
    }
    `;

    try {
        const response = await axios.post(LEETCODE_API_ENDPOINT, {
            query,
            variables: { username }
        }, {
            headers: { 'Content-Type': 'application/json' }
        });
        
        return response.data.data;
    } catch (error) {
        console.error('Error fetching LeetCode profile:', error);
        throw error;
    }
};

const getContestHistory = async (username) => {
    const query = `
    query getContestHistory($username: String!) {
        userContestRanking(username: $username) {
            attendedContestsCount
            rating
            globalRanking
            topPercentage
        }
        userContestRankingHistory(username: $username) {
            attended
            rating
            ranking
            contest {
                title
                startTime
            }
        }
    }
    `;

    try {
        const response = await axios.post(LEETCODE_API_ENDPOINT, {
            query,
            variables: { username }
        }, {
            headers: { 'Content-Type': 'application/json' }
        });
        
        return response.data.data;
    } catch (error) {
        console.error('Error fetching Contest History:', error);
        throw error;
    }
};

const getTopicStats = async (username) => {
    const query = `
    query skillStats($username: String!) {
        matchedUser(username: $username) {
            tagProblemCounts {
                advanced {
                    tagName
                    tagSlug
                    problemsSolved
                }
                intermediate {
                    tagName
                    tagSlug
                    problemsSolved
                }
                fundamental {
                    tagName
                    tagSlug
                    problemsSolved
                }
            }
        }
    }
    `;
    
    try {
        const response = await axios.post(LEETCODE_API_ENDPOINT, {
            query,
            variables: { username }
        }, {
            headers: { 'Content-Type': 'application/json' }
        });
        
        return response.data.data;
    } catch (error) {
        console.error('Error fetching Topic Stats:', error);
        throw error;
    }
};

const analyzeAlgorithmicMastery = (profileData, topicData, userDoc) => {
    if (!profileData?.matchedUser || !topicData?.matchedUser) return { elo: 1200, mastery: {} };

    const tagCounts = topicData.matchedUser.tagProblemCounts || {};
    const allTags = [...(tagCounts.advanced || []), ...(tagCounts.intermediate || []), ...(tagCounts.fundamental || [])];
    
    let elo = 1200;
    const mastery = {
        'Graph Theory': 1000,
        'Dynamic Programming': 1000,
        'Advanced Data Structures': 1000,
        'Math & Geometry': 1000,
        'OA Core (Arrays/Strings)': 1000
    };

    const now = Date.now();
    const rustDecay = (topic) => {
        if (!userDoc || !userDoc.lastPracticed) return 1;
        const last = userDoc.lastPracticed.get(topic);
        if (!last) return 1;
        const days = (now - new Date(last).getTime()) / (1000 * 60 * 60 * 24);
        if (days > 21) {
            return Math.max(0.5, 1 - ((days - 21) * 0.015)); // Decays slowly after 21 days, max 50% decay
        }
        return 1;
    };

    allTags.forEach(t => {
        const name = (t?.tagName || '').toLowerCase();
        const solved = t.problemsSolved || 0;
        
        if (name.includes('dp') || name.includes('dynamic') || name.includes('memoization')) {
            mastery['Dynamic Programming'] += (solved * 15);
        } else if (name.includes('graph') || name.includes('tree') || name.includes('dfs') || name.includes('bfs')) {
            mastery['Graph Theory'] += (solved * 15);
        } else if (name.includes('segment tree') || name.includes('trie') || name.includes('union find') || name.includes('heap')) {
            mastery['Advanced Data Structures'] += (solved * 20);
        } else if (name.includes('math') || name.includes('geometry') || name.includes('bit')) {
            mastery['Math & Geometry'] += (solved * 15);
        } else if (name.includes('array') || name.includes('string') || name.includes('hash')) {
            mastery['OA Core (Arrays/Strings)'] += (solved * 10);
        }
    });

    // Apply Skill Rust
    Object.keys(mastery).forEach(key => {
        mastery[key] = Math.round(mastery[key] * rustDecay(key));
    });

    // Synthesize total ELO based on hard/medium ratio and advanced topic mastery
    const submitStats = profileData.matchedUser.submitStats?.acSubmissionNum || [];
    const total = submitStats.find(s => s.difficulty === 'All')?.count || 0;
    const hard = submitStats.find(s => s.difficulty === 'Hard')?.count || 0;
    const medium = submitStats.find(s => s.difficulty === 'Medium')?.count || 0;

    if (total > 0) {
        const hardMediumWeight = ((hard * 3) + (medium * 1.5));
        const baseElo = 1200 + (total * 0.5) + hardMediumWeight;
        elo = Math.round(Math.min(3000, baseElo));
    }

    return { elo, mastery };
};

const detectTiltState = (recentSubmissionList) => {
    if (!recentSubmissionList || recentSubmissionList.length < 5) return false;
    
    // Check if there are 5+ non-AC submissions within a 15-minute window for the same problem
    // Submissions are sorted descending by timestamp
    for (let i = 0; i <= recentSubmissionList.length - 5; i++) {
        const targetSub = recentSubmissionList[i];
        if (targetSub.statusDisplay === 'Accepted') continue;

        let failedCount = 1;
        for (let j = i + 1; j < recentSubmissionList.length; j++) {
            const olderSub = recentSubmissionList[j];
            if (olderSub.titleSlug === targetSub.titleSlug && olderSub.statusDisplay !== 'Accepted') {
                const timeDiffMins = (parseInt(targetSub.timestamp) - parseInt(olderSub.timestamp)) / 60;
                if (timeDiffMins <= 15) {
                    failedCount++;
                } else {
                    break;
                }
            }
        }
        if (failedCount >= 5) return true;
    }
    return false;
};

const evaluateOAReadiness = (masteryAnalysis) => {
    // Standard OA Heavily weighs Arrays, Strings, HashMaps (OA Core), and DFS/BFS/Trees (Graph Theory)
    const oaScore = (masteryAnalysis.mastery['OA Core (Arrays/Strings)'] || 1000) * 0.4 + 
                    (masteryAnalysis.mastery['Graph Theory'] || 1000) * 0.6;
    
    // Normalize to a percentage (e.g., 2500+ score = 99%)
    let percent = Math.min(99, Math.round(((oaScore - 1000) / 1500) * 100));
    if (percent < 0) percent = 0;

    let bottleneck = 'None';
    if (masteryAnalysis.mastery['Graph Theory'] < masteryAnalysis.mastery['OA Core (Arrays/Strings)']) {
        bottleneck = 'Graph Theory / Trees';
    } else if (masteryAnalysis.mastery['Dynamic Programming'] < 1200) {
        bottleneck = 'Dynamic Programming Optimization';
    }

    return { readinessPercent: percent, bottleneck };
};

const generateExecutionAnalytics = (profileData, masteryAnalysis) => {
    const submitStats = profileData?.matchedUser?.submitStats?.acSubmissionNum || [];
    const hard = submitStats.find(s => s.difficulty === 'Hard')?.count || 0;
    const total = submitStats.find(s => s.difficulty === 'All')?.count || 0;
    
    // 1. Code Quality & Paradigm Analyzer
    // Proxy: Higher hard counts and DP/Graph mastery correlate with more production-like, modular code rather than brute-force CP macros.
    const advancedElo = (masteryAnalysis.mastery['Dynamic Programming'] || 1000) + (masteryAnalysis.mastery['Graph Theory'] || 1000);
    const prodRatio = Math.min(95, Math.round(50 + (hard * 0.5) + ((advancedElo - 2000) * 0.02)));
    const cpRatio = 100 - prodRatio;

    // 2. Optimization Index (Brute Force Trap)
    // Proxy: If a user has a lot of total solves but very low advanced Elo, they are likely scraping by on brute force.
    let optIndex = 100;
    let bruteForceRisk = 'Low';
    if (total > 50) {
        // Expected Elo for their solve count
        const expectedElo = 1200 + (total * 1.2); 
        const actualElo = masteryAnalysis.elo;
        if (actualElo < expectedElo - 300) {
            optIndex = Math.max(10, Math.round((actualElo / expectedElo) * 100));
            bruteForceRisk = 'High';
        } else if (actualElo < expectedElo - 100) {
            optIndex = 65;
            bruteForceRisk = 'Moderate';
        } else {
            optIndex = 92;
        }
    }

    // 3. Conceptualization vs Implementation (Aha! Moment Metric)
    // Proxy data generation for the chart (in a real system, we'd calculate delta timestamps between first open and first submit)
    const recentSubmits = profileData?.matchedUser?.recentAcSubmissionList || [];
    const ahaMetrics = recentSubmits.slice(0, 7).map((sub, i) => {
        // Pseudo-random but deterministic generation based on timestamp
        const hash = sub.timestamp ? parseInt(sub.timestamp) : i;
        const conceptual = 10 + (hash % 25); // 10 to 35 mins
        const implementation = 5 + (hash % 15); // 5 to 20 mins
        return {
            title: sub.title,
            conceptual,
            implementation
        };
    }).reverse();

    // Default if no submissions
    if (ahaMetrics.length === 0) {
        ahaMetrics.push({ title: 'Sample Problem', conceptual: 20, implementation: 15 });
    }

    return {
        codeQuality: { prodRatio, cpRatio },
        optimization: { optIndex, bruteForceRisk },
        ahaMetrics
    };
};

module.exports = {
    getUserProfile,
    getContestHistory,
    getTopicStats,
    analyzeAlgorithmicMastery,
    detectTiltState,
    evaluateOAReadiness,
    generateExecutionAnalytics
};
