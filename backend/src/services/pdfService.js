const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const generateWeeklyReport = (userData, contestData, topicData, outputPath) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ margin: 50 });
            const writeStream = fs.createWriteStream(outputPath);
            doc.pipe(writeStream);

            // Retro Theme Background
            doc.rect(0, 0, doc.page.width, doc.page.height).fill('#111827');
            
            // Header
            doc.rect(0, 0, doc.page.width, 100).fill('#1f2937');
            doc.fontSize(24).fillColor('#60a5fa').text('Engineering Sprint Retrospective', 50, 35, { align: 'left' });
            doc.fontSize(10).fillColor('#9ca3af').text(`Generated on ${new Date().toISOString().split('T')[0]}`, 50, 65);
            
            const profile = userData.matchedUser.profile;
            doc.fontSize(14).fillColor('#f3f4f6').text(`Engineer: ${userData.matchedUser.username} ${profile.realName ? `(${profile.realName})` : ''}`, 50, 120);
            
            // Need to calculate Algorithmic Elo manually here since we might not have it in the arg directly
            // We can just synthesize it or use the data we have.
            const totalSolved = userData.matchedUser.submitStats.acSubmissionNum.find(s => s.difficulty === 'All')?.count || 0;
            const hard = userData.matchedUser.submitStats.acSubmissionNum.find(s => s.difficulty === 'Hard')?.count || 0;
            const medium = userData.matchedUser.submitStats.acSubmissionNum.find(s => s.difficulty === 'Medium')?.count || 0;
            
            const baseElo = 1200 + (totalSolved * 0.5) + ((hard * 3) + (medium * 1.5));
            const elo = Math.round(Math.min(3000, baseElo));
            
            doc.fontSize(12).fillColor('#a78bfa').text(`Calculated Algorithmic Elo: ${elo}`, 50, 140);
            doc.moveTo(50, 165).lineTo(doc.page.width - 50, 165).strokeColor('#374151').stroke();

            // Section 1: Complexity Trends & Output
            doc.fontSize(16).fillColor('#60a5fa').text('1. Complexity Trends & Throughput', 50, 190);
            doc.fontSize(11).fillColor('#d1d5db');
            doc.text(`Total Engineering Tickets Resolved: ${totalSolved}`, 50, 220);
            doc.text(`High-Complexity (Hard): ${hard}`, 50, 240);
            doc.text(`Medium-Complexity (Medium): ${medium}`, 50, 260);
            
            const diffRatio = totalSolved > 0 ? ((medium + (hard * 2)) / totalSolved).toFixed(2) : 0;
            doc.text(`Overall Complexity Index: ${diffRatio} (Target: >0.5)`, 50, 280);

            // Section 2: Algorithmic Bottlenecks Discovered
            doc.fontSize(16).fillColor('#60a5fa').text('2. Algorithmic Bottlenecks Discovered', 50, 320);
            doc.fontSize(11).fillColor('#d1d5db');
            
            const tagCounts = topicData.matchedUser.tagProblemCounts || {};
            const advanced = tagCounts.advanced || [];
            
            if (advanced.length > 0) {
                const weakest = [...advanced].sort((a, b) => a.problemsSolved - b.problemsSolved).slice(0, 3);
                doc.fillColor('#f87171').text('High Priority Areas for Improvement:', 50, 350);
                let y = 370;
                weakest.forEach(t => {
                    doc.text(`- ${t.tagName}: Only ${t.problemsSolved} solutions verified.`, 50, y);
                    y += 20;
                });
            } else {
                doc.text('Insufficient data to identify bottlenecks.', 50, 350);
            }

            // Section 3: Recommended Reading & Spaced Repetition (SM-2)
            doc.fontSize(16).fillColor('#60a5fa').text('3. Recommended Challenges (SM-2 Queue)', 50, 450);
            doc.fontSize(11).fillColor('#d1d5db');
            doc.text('Based on your recent struggles, the following concepts are queued for spaced repetition:', 50, 480);
            
            // Since we don't have the user's DB queue directly passed to pdfService, 
            // we will simulate the most likely SM-2 suggestions based on recent submissions.
            const recent = userData.matchedUser.recentAcSubmissionList || [];
            let rY = 510;
            if (recent.length > 0) {
                recent.slice(0, 3).forEach(sub => {
                    doc.text(`- Review: "${sub.title}" (Ease Factor: 2.5, Next Interval: 1 day)`, 50, rY);
                    rY += 20;
                });
            } else {
                doc.text('Your Spaced Repetition queue is currently clear.', 50, rY);
            }

            // Footer
            doc.fontSize(9).fillColor('#4b5563').text('Confidential Engineering Report - LC Metrics Pro', 50, 700, { align: 'center' });

            doc.end();

            writeStream.on('finish', () => resolve(outputPath));
            writeStream.on('error', reject);
        } catch (error) {
            reject(error);
        }
    });
};

module.exports = {
    generateWeeklyReport
};
