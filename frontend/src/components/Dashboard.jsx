import React from 'react';
import { motion } from 'framer-motion';
import { Line, Radar, Bar } from 'react-chartjs-2';
import { ActivityCalendar } from 'react-activity-calendar';
import {
  User,
  Activity,
  BrainCircuit,
  Target,
  Trophy,
  Battery,
  Compass,
  CalendarDays,
  Rocket,
  ShieldAlert,
  TrendingUp,
  Sparkles,
  Zap,
  BadgeCheck,
} from 'lucide-react';
import { Chart as ChartJS, registerables } from 'chart.js';

ChartJS.register(...registerables);

const RadialRing = ({ value, max, color, label }) => {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const safeMax = max > 0 ? max : 1;
  const strokeDashoffset = circumference - ((value / safeMax) * circumference) || 0;

  return (
    <div className="ring-container">
      <svg width="100" height="100" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r={radius} stroke="rgba(255,255,255,0.12)" strokeWidth="8" fill="none" />
        <motion.circle
          cx="50"
          cy="50"
          r={radius}
          stroke={color}
          strokeWidth="8"
          fill="none"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          strokeLinecap="round"
        />
      </svg>
      <div className="ring-text">
        <div className="ring-value" style={{ color }}>
          {value}
        </div>
        <div className="ring-label">{label}</div>
      </div>
    </div>
  );
};

const ProgressBar = ({ label, current, target, color }) => {
  const percent = Math.min(100, Math.max(0, (current / (target || 1)) * 100));

  return (
    <div className="progress-block">
      <div className="progress-meta">
        <span>{label}</span>
        <span>
          {current} / {target}
        </span>
      </div>
      <div className="progress-track">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          className="progress-fill"
          style={{ background: color }}
        />
      </div>
    </div>
  );
};

const Dashboard = ({ data }) => {
  const { user, profile, contest, topics } = data || {};

  const matchedUser = profile?.matchedUser || {};
  const submitStats = matchedUser.submitStats?.acSubmissionNum || [];

  const total = submitStats.find((s) => s.difficulty === 'All')?.count || 0;
  const easy = submitStats.find((s) => s.difficulty === 'Easy')?.count || 0;
  const medium = submitStats.find((s) => s.difficulty === 'Medium')?.count || 0;
  const hard = submitStats.find((s) => s.difficulty === 'Hard')?.count || 0;

  const streakScore = Math.min(20, (user?.streak || 0) * 1.5);
  const diffRatio = total > 0 ? (medium + hard * 2) / total : 0;
  const diffScore = Math.min(40, diffRatio * 40);
  const rating = contest?.userContestRanking?.rating || 1500;
  const ratingScore = Math.min(40, Math.max(0, (rating - 1200) / 25));
  const irs = Math.round(streakScore + diffScore + ratingScore) || 0;

  let irsColor = '#f43f5e';
  if (irs > 50) irsColor = '#fbbf24';
  if (irs > 75) irsColor = '#34d399';

  const tagCounts = topics?.matchedUser?.tagProblemCounts || {};
  const allTags = [...(tagCounts.advanced || []), ...(tagCounts.intermediate || []), ...(tagCounts.fundamental || [])];

  const bucketMap = {
    'Dynamic Programming': 0,
    'Graphs & Trees': 0,
    'Arrays & Hashing': 0,
    'Math & Logic': 0,
    'Sorting & Searching': 0,
  };

  allTags.forEach((t) => {
    const name = (t?.tagName || '').toLowerCase();
    if (name.includes('dp') || name.includes('dynamic')) bucketMap['Dynamic Programming'] += t.problemsSolved || 0;
    else if (name.includes('graph') || name.includes('tree') || name.includes('dfs') || name.includes('bfs')) bucketMap['Graphs & Trees'] += t.problemsSolved || 0;
    else if (name.includes('array') || name.includes('hash') || name.includes('string')) bucketMap['Arrays & Hashing'] += t.problemsSolved || 0;
    else if (name.includes('math') || name.includes('bit') || name.includes('geometry')) bucketMap['Math & Logic'] += t.problemsSolved || 0;
    else if (name.includes('sort') || name.includes('search') || name.includes('pointer')) bucketMap['Sorting & Searching'] += t.problemsSolved || 0;
  });

  const diffBuckets = [
    { label: 'Easy', count: easy, color: '#38bdf8' },
    { label: 'Medium', count: medium, color: '#a855f7' },
    { label: 'Hard', count: hard, color: '#f43f5e' },
  ];

  const sortedTopics = Object.entries(bucketMap)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
    .map(([name, value]) => ({ name, value }));

  const topicSummary = sortedTopics.length
    ? `Top areas: ${sortedTopics.map((t) => `${t.name} (${t.value})`).join(', ')}`
    : 'Awaiting problem tags...';

  const radarData = {
    labels: Object.keys(bucketMap),
    datasets: [
      {
        label: 'Problems Solved',
        data: Object.values(bucketMap),
        backgroundColor: 'rgba(56, 189, 248, 0.2)',
        borderColor: '#38bdf8',
        pointBackgroundColor: '#fff',
        borderWidth: 2,
      },
    ],
  };

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      r: {
        angleLines: { color: 'rgba(255,255,255,0.1)' },
        grid: { color: 'rgba(255,255,255,0.1)' },
        pointLabels: { color: '#a1a1aa', font: { size: 10 } },
        ticks: { display: false },
      },
    },
    plugins: { legend: { display: false } },
  };

  const strongestTopic = Object.keys(bucketMap).reduce((a, b) => (bucketMap[a] > bucketMap[b] ? a : b)) || 'Basics';
  const weakestTopic = Object.keys(bucketMap).reduce((a, b) => (bucketMap[a] < bucketMap[b] ? a : b)) || 'Advanced Data Structures';

  let persona = 'The Novice';
  let personaColor = '#a1a1aa';
  if (irs >= 80) { persona = 'The Grandmaster'; personaColor = '#facc15'; }
  else if (hard > medium && hard > 20) { persona = 'The Hardcode Tryhard'; personaColor = '#f43f5e'; }
  else if (bucketMap['Dynamic Programming'] > 30) { persona = 'The DP Wizard'; personaColor = '#a855f7'; }
  else if (user?.streak > 30) { persona = 'The Consistent Grinder'; personaColor = '#34d399'; }
  else if (total > 300) { persona = 'The Veteran'; personaColor = '#38bdf8'; }

  let tier = 'Unranked';
  let tierColor = '#a1a1aa';
  if (rating > 2100) { tier = 'Grandmaster'; tierColor = '#facc15'; }
  else if (rating > 1900) { tier = 'Diamond'; tierColor = '#38bdf8'; }
  else if (rating > 1700) { tier = 'Platinum'; tierColor = '#34d399'; }
  else if (rating > 1500) { tier = 'Gold'; tierColor = '#fbbf24'; }
  else if (rating > 1300) { tier = 'Silver'; tierColor = '#94a3b8'; }
  else if (rating > 0) { tier = 'Bronze'; tierColor = '#b45309'; }

  const nextSolvedTarget = Math.ceil((total + 1) / 100) * 100;
  const solvedDelta = nextSolvedTarget - total;

  let nextTier = 'Silver';
  let nextTierTarget = 1300;
  if (rating > 2100) { nextTier = 'Legend'; nextTierTarget = 2400; }
  else if (rating > 1900) { nextTier = 'Grandmaster'; nextTierTarget = 2100; }
  else if (rating > 1700) { nextTier = 'Diamond'; nextTierTarget = 1900; }
  else if (rating > 1500) { nextTier = 'Platinum'; nextTierTarget = 1700; }
  else if (rating > 1300) { nextTier = 'Gold'; nextTierTarget = 1500; }

  const ratingDelta = Math.round(nextTierTarget - rating);

  const history = contest?.userContestRankingHistory?.filter((h) => h.attended) || [];
  const contestChartData = {
    labels: history.map((h) => h?.contest?.title?.replace('Weekly Contest ', 'W').replace('Biweekly Contest ', 'B') || 'Contest'),
    datasets: [
      {
        label: 'Rating',
        data: history.map((h) => h?.rating || 1500),
        borderColor: '#a855f7',
        backgroundColor: 'rgba(168, 85, 247, 0.2)',
        tension: 0.4,
        fill: true,
        pointRadius: 0,
        pointHoverRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } },
      x: { grid: { display: false }, ticks: { color: '#a1a1aa', maxTicksLimit: 8 } },
    },
  };

  let calendarData = [];
  try {
    const rawCal = JSON.parse(matchedUser.submissionCalendar || '{}');
    calendarData = Object.keys(rawCal).map((timestamp) => ({
      date: new Date(Number(timestamp) * 1000).toISOString().split('T')[0],
      count: rawCal[timestamp],
      level: Math.min(4, Math.ceil(rawCal[timestamp] / 2)),
    }));
    calendarData.sort((a, b) => new Date(a.date) - new Date(b.date));
  } catch (e) {
    console.error(e);
  }

  if (calendarData.length === 0) {
    calendarData = [{ date: new Date().toISOString().split('T')[0], count: 0, level: 0 }];
  }

  const monthMap = {};
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  calendarData.forEach((d) => {
    const dateObj = new Date(d.date);
    const monthYear = `${monthNames[dateObj.getMonth()]} '${dateObj.getFullYear().toString().substring(2)}`;
    if (!monthMap[monthYear]) monthMap[monthYear] = 0;
    monthMap[monthYear] += d.count;
  });

  const timelineData = {
    labels: Object.keys(monthMap),
    datasets: [
      {
        label: 'Submissions',
        data: Object.values(monthMap),
        backgroundColor: Object.values(monthMap).map((v) => (v < 10 ? 'rgba(244, 63, 94, 0.8)' : v > 40 ? 'rgba(52, 211, 153, 0.8)' : 'rgba(56, 189, 248, 0.8)')),
        borderRadius: 4,
      },
    ],
  };

  const timelineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (ctx) => `${ctx.raw} submissions` } },
    },
    scales: {
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } },
      x: { grid: { display: false }, ticks: { color: '#a1a1aa' } },
    },
  };

  const activeDays = calendarData.filter((d) => d.count > 0).length;
  const recentDays = calendarData.slice(-30).filter((d) => d.count > 0).length;
  let burnoutState = 'Optimal Pacing';
  let burnoutColor = '#34d399';
  if (recentDays > 25 && hard > 50) { burnoutState = 'High Burnout Risk'; burnoutColor = '#f43f5e'; }
  else if (recentDays < 5) { burnoutState = 'Low Momentum'; burnoutColor = '#fbbf24'; }

  const restDaySuggestion = recentDays > 10 ? 'Tomorrow' : 'Not needed right now';
  const insightSummary = hard > medium ? 'Your profile leans toward depth and endurance.' : 'Your growth curve favors breadth—layer in harder patterns next.';

  return (
    <div className="dashboard-grid">
      <motion.div className="bento-card profile-card" whileHover={{ scale: 1.02 }}>
        <div className="card-title">
          <User size={16} /> Profile Overview
        </div>
        <div className="profile-top">
          <img src={matchedUser.profile?.userAvatar || 'https://www.gravatar.com/avatar?d=mp'} className="avatar" alt="Avatar" />
          <div>
            <div className="username">{matchedUser.username || 'Unknown'}</div>
            <div className="persona-chip" style={{ color: personaColor }}>
              {persona}
            </div>
          </div>
        </div>
        <div className="summary-row">
          <div>
            <div className="subtle-label">Rating</div>
            <div className="metric-value" style={{ color: tierColor }}>
              {rating}
            </div>
          </div>
          <div>
            <div className="subtle-label">Solved Problems</div>
            <div className="metric-value" style={{ color: '#38bdf8' }}>
              {total}
            </div>
          </div>
        </div>
        <div className="summary-row small-gap">
          <div>
            <div className="subtle-label">Top Tier</div>
            <div className="metric-value">{tier}</div>
          </div>
          <div>
            <div className="subtle-label">Contest Rank</div>
            <div className="metric-value">{contest?.userContestRanking?.topPercentage ? `${contest.userContestRanking.topPercentage}%` : 'N/A'}</div>
          </div>
        </div>
      </motion.div>

      <motion.div className="bento-card readiness-card" whileHover={{ scale: 1.02 }}>
        <div className="card-title">
          <Target size={16} /> Rank Goal & Rating
        </div>
        <ProgressBar label="Current Rating" current={Math.round(rating)} target={2200} color="#a855f7" />
        <ProgressBar label="Target Rating (1800+)" current={Math.min(Math.round(rating), 1800)} target={1800} color="#38bdf8" />
        <ProgressBar label="Hard/Medium Ratio" current={Math.round(diffRatio * 100)} target={30} color="#f43f5e" />
      </motion.div>

      <motion.div className="bento-card distribution-card" whileHover={{ scale: 1.02 }}>
        <div className="card-title">
          <Compass size={16} /> Difficulty Distribution
        </div>
        <div className="distribution-grid">
          {diffBuckets.map((bucket) => (
            <div key={bucket.label} className="difficulty-row">
              <div className="difficulty-meta">
                <span>{bucket.label}</span>
                <span>{bucket.count}</span>
              </div>
              <div className="progress-track small">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (bucket.count / Math.max(total, 1)) * 100)}%` }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                  className="progress-fill"
                  style={{ background: bucket.color }}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="meta-text">Hard and medium problems are the best path to faster rank improvement.</div>
      </motion.div>

      <motion.div className="bento-card milestone-card" whileHover={{ scale: 1.02 }}>
        <div className="card-title">
          <Rocket size={16} /> Milestone Progression
        </div>
        <div className="milestone-block">
          <div className="subtle-label">Next Solve Target</div>
          <div className="metric-value accent-blue">{solvedDelta > 0 ? `${solvedDelta} problems away` : 'Achieved!'}</div>
          <div className="meta-text">{nextSolvedTarget} club target</div>
        </div>
        <div className="milestone-block">
          <div className="subtle-label">Next Rank Target</div>
          <div className="metric-value accent-purple">{ratingDelta > 0 ? `${ratingDelta} points away` : 'Achieved!'}</div>
          <div className="meta-text">{nextTier} threshold</div>
        </div>
      </motion.div>

      <motion.div className="bento-card heatmap-card" whileHover={{ scale: 1.01 }}>
        <div className="card-title">
          <CalendarDays size={16} /> 365-Day Activity Matrix
        </div>
        <div className="heatmap-shell">
          <ActivityCalendar
            data={calendarData}
            blockSize={16}
            blockMargin={8}
            blockRadius={5}
            theme={{ light: ['#18181b', '#0369a1', '#0284c7', '#38bdf8', '#7dd3fc'], dark: ['#18181b', '#0369a1', '#0284c7', '#38bdf8', '#7dd3fc'] }}
            colorScheme="dark"
            labels={{ totalCount: '{{count}} submissions logged' }}
          />
        </div>
      </motion.div>

      <motion.div className="bento-card grind-card" whileHover={{ scale: 1.02 }}>
        <div className="card-title">
          <Battery size={16} /> The Grind Output
        </div>
        <div className="metric-grid">
          <div className="metric-box">
            <div className="subtle-label">Active Days</div>
            <div className="metric-value">{activeDays}</div>
          </div>
          <div className="metric-box">
            <div className="subtle-label">Current Streak</div>
            <div className="metric-value accent-red">{user?.streak || 0}</div>
          </div>
          <div className="metric-box wide">
            <div className="subtle-label">Burnout Risk Assessment</div>
            <div className="status-pill" style={{ color: burnoutColor }}>
              {burnoutState === 'High Burnout Risk' ? <ShieldAlert size={16} /> : <Zap size={16} />}
              {burnoutState}
            </div>
            <div className="meta-text">Suggested rest day: {restDaySuggestion}</div>
          </div>
        </div>
      </motion.div>

      <motion.div className="bento-card timeline-card" whileHover={{ scale: 1.01 }}>
        <div className="timeline-grid">
          <div>
            <div className="card-title">
              <Activity size={16} /> Rating Trajectory
            </div>
            <div className="chart-shell tall">
              {history.length > 0 ? <Line data={contestChartData} options={chartOptions} /> : <div className="empty-chart">No contest history</div>}
            </div>
          </div>

          <div>
            <div className="card-title">
              <TrendingUp size={16} /> Grind vs. Lazy Timeline
            </div>
            <div className="chart-shell tall">
              <Bar data={timelineData} options={timelineOptions} />
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div className="bento-card feed-card" whileHover={{ scale: 1.01 }}>
        <div>
          <div className="card-title">
            <Activity size={16} /> Live Executions
          </div>
          <div className="recent-list">
            {profile?.recentAcSubmissionList?.slice(0, 8).map((sub) => (
              <div key={sub?.id || Math.random()} className="recent-item">
                <div>
                  <div className="recent-title">{sub?.title || 'Unknown Problem'}</div>
                  <div className="recent-time">{sub?.timestamp ? new Date(Number(sub.timestamp) * 1000).toLocaleDateString() : 'N/A'}</div>
                </div>
                <BadgeCheck size={16} color="#34d399" />
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="card-title">
            <Trophy size={16} /> Trophy Vault
          </div>
          <div className="badge-grid">
            {matchedUser.badges?.map((badge) => (
              <div key={badge?.id || Math.random()} className="badge-item">
                {badge?.icon && (
                  <img
                    src={badge.icon.startsWith('http') ? badge.icon : `https://leetcode.com${badge.icon}`}
                    alt={badge?.displayName}
                    className="badge-icon"
                  />
                )}
                <div className="badge-name">{badge?.displayName}</div>
              </div>
            ))}
            {!matchedUser.badges?.length && <div className="meta-text">No trophies unlocked yet.</div>}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Dashboard;
