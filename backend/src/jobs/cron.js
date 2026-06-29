const cron = require('node-cron');
const User = require('../models/User');
const leetcodeService = require('../services/leetcodeService');

// Helper for SuperMemo-2 logic
const calculateSM2 = (quality, prevInterval, prevEaseFactor) => {
    let easeFactor = prevEaseFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    if (easeFactor < 1.3) easeFactor = 1.3;
    
    let interval;
    if (quality < 3) {
        interval = 1;
    } else if (prevInterval === 0) {
        interval = 1;
    } else if (prevInterval === 1) {
        interval = 6;
    } else {
        interval = Math.round(prevInterval * easeFactor);
    }
    return { interval, easeFactor };
};

// Run every day at midnight (00:00)
const startCronJobs = () => {
    cron.schedule('0 0 * * *', async () => {
        console.log('[CRON] Running SM-2 spaced repetition & streak job...');
        try {
            const users = await User.find({});
            for (let user of users) {
                const profile = await leetcodeService.getUserProfile(user.username);
                if (profile && profile.matchedUser) {
                    const currentTotal = profile.matchedUser.submitStats.acSubmissionNum.find(s => s.difficulty === 'All')?.count || 0;
                    
                    if (currentTotal > user.totalSolved) {
                        user.streak += 1;
                        user.totalSolved = currentTotal;
                    } else {
                        user.streak = 0;
                    }

                    // SM-2 Spaced Repetition Logic based on recent failed/struggled concepts
                    const recentSubmissions = profile.recentAcSubmissionList || [];
                    const now = new Date();
                    
                    recentSubmissions.forEach(sub => {
                        // In a real app we'd fetch actual failure counts. For now, simulate difficulty-based quality.
                        // Assuming Hard = quality 2 (struggled), Medium = 4, Easy = 5
                        let quality = 4;
                        // Let's assume some pseudo-randomness for the demo, or just add recent problems to the queue to review
                        if (sub.title.length % 2 === 0) quality = 2; // Simulated struggle
                        
                        if (quality < 4) {
                            const existingIdx = user.spacedRepetitionQueue.findIndex(q => q.titleSlug === sub.titleSlug);
                            if (existingIdx >= 0) {
                                const item = user.spacedRepetitionQueue[existingIdx];
                                const { interval, easeFactor } = calculateSM2(quality, item.interval, item.easeFactor);
                                item.interval = interval;
                                item.easeFactor = easeFactor;
                                item.nextReviewDate = new Date(now.getTime() + (interval * 24 * 60 * 60 * 1000));
                            } else {
                                user.spacedRepetitionQueue.push({
                                    titleSlug: sub.titleSlug,
                                    title: sub.title,
                                    difficulty: 'Unknown',
                                    nextReviewDate: new Date(now.getTime() + (1 * 24 * 60 * 60 * 1000)),
                                    interval: 1,
                                    easeFactor: 2.5
                                });
                            }
                        }
                    });

                    user.lastUpdated = now;
                    await user.save();
                    console.log(`[CRON] Processed ${user.username}: Streak ${user.streak}, Queue Size ${user.spacedRepetitionQueue.length}`);
                }
            }
        } catch (error) {
            console.error('[CRON] Error:', error);
        }
    });
};

module.exports = startCronJobs;
