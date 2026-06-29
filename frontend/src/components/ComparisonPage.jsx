import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, registerables } from 'chart.js';
import {
  ArrowLeftRight,
  Search,
  Sparkles,
  CalendarDays,
  Flame,
  Trophy,
  TimerReset,
  TrendingUp,
  Sword,
  BrainCircuit,
  Medal,
} from 'lucide-react';
import { fetchUserData } from '../services/api';

ChartJS.register(...registerables);

const parseSubmissionCalendar = (calendarString) => {
  try {
    const raw = JSON.parse(calendarString || '{}');
    return Object.entries(raw).map(([timestamp, count]) => ({
      date: new Date(Number(timestamp) * 1000).toISOString().split('T')[0],
      count: Number(count) || 0,
    }));
  } catch {
    return [];
  }
};

const buildMetrics = (data) => {
  const { user, profile, contest, topics } = data || {};
  const matchedUser = profile?.matchedUser || {};
  const submitStats = matchedUser.submitStats?.acSubmissionNum || [];
  const round = (value) => Math.round(Number(value) || 0);

  const total = round(submitStats.find((s) => s.difficulty === 'All')?.count);
  const easy = round(submitStats.find((s) => s.difficulty === 'Easy')?.count);
  const medium = round(submitStats.find((s) => s.difficulty === 'Medium')?.count);
  const hard = round(submitStats.find((s) => s.difficulty === 'Hard')?.count);
  const rating = round(contest?.userContestRanking?.rating || 1500);
  const topPercentage = contest?.userContestRanking?.topPercentage || null;
  const streak = round(user?.streak);
  const recentCount = round(profile?.recentAcSubmissionList?.length);
  const history = contest?.userContestRankingHistory?.filter((h) => h?.attended) || [];

  const calendarData = parseSubmissionCalendar(matchedUser.submissionCalendar);
  const activeDays = round(calendarData.filter((day) => day.count > 0).length);
  const recentActiveDays = round(calendarData.slice(-30).filter((day) => day.count > 0).length);
  const challengeFocus = hard > medium ? 'Depth-driven' : 'Breadth-driven';

  const monthBuckets = {};
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  calendarData.forEach((day) => {
    const date = new Date(day.date);
    const key = `${monthNames[date.getMonth()]} '${date.getFullYear().toString().slice(-2)}`;
    monthBuckets[key] = (monthBuckets[key] || 0) + day.count;
  });

  const activityTrend = Object.values(monthBuckets).slice(-6);
  const labelTrend = Object.keys(monthBuckets).slice(-6);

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

  const strongestTopic = Object.keys(bucketMap).reduce((a, b) => (bucketMap[a] > bucketMap[b] ? a : b), 'Basics');
  const overallScore = Math.round(total * 0.35 + rating * 0.25 + streak * 2 + activeDays * 0.8 + recentCount * 0.3 + hard * 0.5);

  const weakTopics = Object.entries(bucketMap)
    .sort(([, a], [, b]) => a - b)
    .slice(0, 2)
    .map(([name]) => name);

  const strongTopics = Object.entries(bucketMap)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 2)
    .map(([name]) => name);

  const contestCount = round(history.length);

  return {
    username: matchedUser.username || 'Unknown',
    avatar: matchedUser.profile?.userAvatar || 'https://www.gravatar.com/avatar?d=mp',
    total,
    easy,
    medium,
    hard,
    rating,
    topPercentage,
    streak,
    recentCount,
    activeDays,
    recentActiveDays,
    challengeFocus,
    strongestTopic,
    overallScore,
    topicBreakdown: bucketMap,
    activityTrend,
    trendLabels: labelTrend,
    weakTopics,
    strongTopics,
    contestCount,
  };
};

const ComparisonRow = ({ label, left, right, higherIsBetter = true, formatter = (value) => value }) => {
  const isLeftBetter = higherIsBetter ? left > right : left < right;
  const leftPercent = Math.min(100, Math.max(10, (left / Math.max(right, 1)) * 100));
  const rightPercent = Math.min(100, Math.max(10, (right / Math.max(left, 1)) * 100));

  return (
    <div className="compare-row">
      <div className="compare-row-meta">
        <span>{label}</span>
        <strong>{isLeftBetter ? 'Lead' : 'Edge'}</strong>
      </div>
      <div className="compare-bars">
        <div className="compare-bar left-bar" style={{ width: `${leftPercent}%` }}>
          <span>{formatter(left)}</span>
        </div>
        <div className="compare-bar right-bar" style={{ width: `${rightPercent}%` }}>
          <span>{formatter(right)}</span>
        </div>
      </div>
    </div>
  );
};

const TopicComparisonRow = ({ topic, left, right }) => {
  const leftValue = left || 0;
  const rightValue = right || 0;
  const max = Math.max(leftValue, rightValue, 1);

  return (
    <div className="topic-row">
      <span className="topic-name">{topic}</span>
      <div className="topic-bar-shell">
        <div className="topic-bar left-bar" style={{ width: `${(leftValue / max) * 100}%` }} />
      </div>
      <span className="topic-value">{leftValue}</span>
      <div className="topic-bar-shell right-shell">
        <div className="topic-bar right-bar" style={{ width: `${(rightValue / max) * 100}%` }} />
      </div>
      <span className="topic-value">{rightValue}</span>
    </div>
  );
};

const MetricTile = ({ label, left, right, unit = '' }) => {
  const max = Math.max(left, right, 1);
  const leftPct = Math.round((left / max) * 100);
  const rightPct = Math.round((right / max) * 100);
  const leftLead = left === right ? 'Tie' : left > right ? 'A leads' : 'B leads';

  return (
    <div className="metric-tile">
      <div className="metric-tile-header">
        <span>{label}</span>
        <span className={`metric-pill ${left === right ? 'tie' : left > right ? 'left' : 'right'}`}>{leftLead}</span>
      </div>
      <div className="metric-values">
        <span>{left}{unit}</span>
        <span>{right}{unit}</span>
      </div>
      <div className="metric-progress-shell">
        <div className="metric-progress left-progress" style={{ width: `${leftPct}%` }} />
        <div className="metric-progress right-progress" style={{ width: `${rightPct}%` }} />
      </div>
    </div>
  );
};

const ComparisonPage = () => {
  const [leftUser, setLeftUser] = useState('');
  const [rightUser, setRightUser] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [comparisonData, setComparisonData] = useState(null);

  const handleCompare = async (event) => {
    event.preventDefault();
    const a = leftUser.trim();
    const b = rightUser.trim();

    if (!a || !b) {
      setError('Enter two LeetCode usernames to compare.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [leftData, rightData] = await Promise.all([fetchUserData(a), fetchUserData(b)]);
      setComparisonData({
        left: buildMetrics(leftData),
        right: buildMetrics(rightData),
      });
    } catch {
      setError('One or both profiles could not be loaded.');
      setComparisonData(null);
    } finally {
      setLoading(false);
    }
  };

  const left = comparisonData?.left;
  const right = comparisonData?.right;

  const metricsBoard = left && right ? [
    { label: 'Solved questions', left: left.total, right: right.total, unit: '' },
    { label: 'Hard problems', left: left.hard, right: right.hard, unit: '' },
    { label: 'Contest rating', left: left.rating, right: right.rating, unit: '' },
    { label: 'Current streak', left: left.streak, right: right.streak, unit: 'd' },
    { label: 'Active days', left: left.activeDays, right: right.activeDays, unit: '' },
    { label: 'Recent momentum', left: left.recentActiveDays, right: right.recentActiveDays, unit: '' },
  ] : [];

  const metricWins = metricsBoard.reduce(
    (acc, item) => {
      if (item.left > item.right) acc.left += 1;
      else if (item.left < item.right) acc.right += 1;
      return acc;
    },
    { left: 0, right: 0 }
  );

  const battleWinner = left && right ? (left.overallScore === right.overallScore ? 'Tie' : left.overallScore > right.overallScore ? left.username : right.username) : null;
  const scoreGap = left && right ? Math.abs(left.overallScore - right.overallScore) : 0;

  const gapMetrics = metricsBoard
    .map((item) => ({
      ...item,
      gap: Math.round(Math.abs(item.left - item.right)),
      leader: item.left === item.right ? 'Tie' : item.left > item.right ? left.username : right.username,
    }))
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 3);

  const battleNarrative = left && right
    ? left.overallScore === right.overallScore
      ? 'This comparison is tightly matched across core metrics, signaling strong recruiter appeal from both sides.'
      : `${battleWinner} holds the edge with a cleaner momentum story and stronger execution signal.`
    : '';

  const aiInsights = left && right
    ? [
        battleWinner === 'Tie'
          ? 'The matchup is neck-and-neck; hiring confidence should hinge on next-week contest execution and consistency.'
          : `${battleWinner} has the stronger momentum story and the clearer recruiter signal right now.`,
        `${left.username} is strongest in ${left.strongestTopic}, while ${right.username} can turn ${right.weakTopics.join(' and ')} into a sharper interview narrative.`,
        'Actionable play: focus the next two weeks on hard problems and contest-style pacing, not just tallying submissions.',
      ]
    : [];

  return (
    <div className="compare-page">
      <motion.section className="compare-hero" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div>
          <p className="eyebrow">Friend showdown</p>
          <h2>Compare two grinders on skill, consistency, and momentum.</h2>
          <p>
            Review solved questions, difficulty mix, streaks, contest strength, and daily coverage in one polished side-by-side view.
          </p>
        </div>
        <div className="compare-pill-list">
          <span className="insight-chip"><Sparkles size={14} /> Skill lens</span>
          <span className="insight-chip"><CalendarDays size={14} /> Days covered</span>
          <span className="insight-chip"><TrendingUp size={14} /> Momentum view</span>
        </div>
      </motion.section>

      <form className="compare-form" onSubmit={handleCompare}>
        <div className="compare-input-card">
          <label>Friend A</label>
          <div className="compare-input-shell">
            <Search size={16} />
            <input value={leftUser} onChange={(e) => setLeftUser(e.target.value)} placeholder="e.g. alice" />
          </div>
        </div>
        <button type="submit" className="search-btn compare-submit" disabled={loading}>
          {loading ? 'Comparing...' : <><ArrowLeftRight size={16} /> Compare</>}
        </button>
        <div className="compare-input-card">
          <label>Friend B</label>
          <div className="compare-input-shell">
            <Search size={16} />
            <input value={rightUser} onChange={(e) => setRightUser(e.target.value)} placeholder="e.g. bob" />
          </div>
        </div>
      </form>

      {error && <div className="message-card error-card">{error}</div>}

      {!left && !right && !loading && !error && (
        <div className="empty-state">
          <Sword size={44} />
          <h3>Ready for a head-to-head showdown</h3>
          <p>Enter two usernames to unlock a focused comparison view.</p>
        </div>
      )}

      {loading && (
        <div className="empty-state loading-state">
          <div className="spinner" />
          <h3>Gathering both profiles...</h3>
        </div>
      )}

      {left && right && (
        <motion.div className="comparison-grid" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <div className="bento-card compare-summary-card">
            <div className="card-title"><BrainCircuit size={16} /> Overview</div>
            <div className="comparison-headline">
              <div className="profile-overview">
                <img src={left.avatar} alt={left.username} className="avatar" />
                <div>
                  <h3>{left.username}</h3>
                  <p>Overall score {left.overallScore}</p>
                </div>
              </div>
              <div className="versus-pill">VS</div>
              <div className="profile-overview">
                <img src={right.avatar} alt={right.username} className="avatar" />
                <div>
                  <h3>{right.username}</h3>
                  <p>Overall score {right.overallScore}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bento-card compare-insights-card">
            <div className="card-title"><Flame size={16} /> What stands out</div>
            <div className="insight-stack compact-stack">
              <div className="insight-card primary-card">
                <h4><TimerReset size={14} /> Practice footprint</h4>
                <p>{left.username} has logged {left.recentCount} recent submissions versus {right.recentCount} for {right.username}.</p>
              </div>
              <div className="insight-card warning-card">
                <h4><CalendarDays size={14} /> Days covered</h4>
                <p>{left.username} covered {left.activeDays} active days while {right.username} covered {right.activeDays}.</p>
              </div>
              <div className="insight-card primary-card">
                <h4><Sparkles size={14} /> Strongest focus</h4>
                <p>{left.username} leans toward {left.strongestTopic}; {right.username} leans toward {right.strongestTopic}.</p>
              </div>
            </div>
          </div>

          <div className="bento-card compare-planner-card">
            <div className="card-title"><CalendarDays size={16} /> Strengths and weakness moves</div>
            <div className="planner-list">
              <div className="planner-item">
                <strong>{left.username}'s strength</strong>
                <p>Owns {left.strongestTopic} and strong contest momentum, which makes the profile feel polished and ready for technical interviews.</p>
              </div>
              <div className="planner-item">
                <strong>{right.username}'s growth zone</strong>
                <p>Needs to convert {right.weakTopics.join(' and ')} into disciplined problem sets for a sharper recruiter story.</p>
              </div>
              <div className="planner-item">
                <strong>High-impact next step</strong>
                <p>Focus the next two weeks on hard problems and contest-readiness work to turn streaks into demonstrable progress.</p>
              </div>
            </div>
          </div>

          <div className="bento-card compare-topic-card">
            <div className="card-title"><Medal size={16} /> Topic-based showdown</div>
            <div className="topic-grid">
              {Object.keys(left.topicBreakdown || {}).map((topic) => (
                <TopicComparisonRow key={topic} topic={topic} left={left.topicBreakdown[topic]} right={right.topicBreakdown[topic]} />
              ))}
            </div>
          </div>

          <div className="bento-card compare-summary-card">
            <div className="card-title"><BrainCircuit size={16} /> Comparison score</div>
            <div className="battle-summary">
              <div className="battle-score-panel">
                <div className="battle-score-shell left-score">
                  <span className="small-label">{left.username}</span>
                  <strong>{left.overallScore}</strong>
                </div>
                <div className="battle-gap">
                  <span>{battleWinner === 'Tie' ? 'Even match' : `${battleWinner} is ahead`}</span>
                  <p>{scoreGap} point gap</p>
                </div>
                <div className="battle-score-shell right-score">
                  <span className="small-label">{right.username}</span>
                  <strong>{right.overallScore}</strong>
                </div>
              </div>
              <div className="battle-radar-replacement">
                <div className="battle-kpi-card leading-card">
                  <span>Wins</span>
                  <strong>{metricWins.left} vs {metricWins.right}</strong>
                  <p>{battleWinner === 'Tie' ? 'Balanced comparison' : `${battleWinner} wins the majority of the core metrics.`}</p>
                </div>
                <div className="battle-kpi-card insight-card">
                  <span>Recruiter signal</span>
                  <strong>{left.overallScore === right.overallScore ? 'Neutral' : 'Positive'}</strong>
                  <p>{left.overallScore === right.overallScore ? 'Both profiles are equally strong.' : `${battleWinner} demonstrates the stronger immediate signal.`}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bento-card compare-metrics-card">
            <div className="card-title"><Trophy size={16} /> Metric leaderboards</div>
            <div className="metric-grid dashboard-metric-grid">
              {metricsBoard.map((metric) => (
                <MetricTile key={metric.label} {...metric} />
              ))}
            </div>
          </div>

          <div className="bento-card compare-gap-card">
            <div className="card-title"><Sparkles size={16} /> Biggest skill gaps</div>
            <div className="gap-grid">
              {gapMetrics.map((metric) => (
                <div className="gap-card" key={metric.label}>
                  <div className="gap-card-header">
                    <span>{metric.label}</span>
                    <strong>{metric.gap}{metric.unit}</strong>
                  </div>
                  <p>{metric.leader} leads by {metric.gap} {metric.unit || 'points'}.</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bento-card compare-insights-card">
            <div className="card-title"><Flame size={16} /> AI comparison insights</div>
            <div className="insight-stack premium-insights">
              {aiInsights.map((insight, idx) => (
                <div className="insight-card" key={idx}>
                  <p>{insight}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bento-card compare-trend-card">
            <div className="card-title"><TrendingUp size={16} /> Momentum trend</div>
            <div className="trend-chart">
              <Line
                data={{
                  labels: left.trendLabels,
                  datasets: [
                    {
                      label: left.username,
                      data: left.activityTrend,
                      borderColor: '#38bdf8',
                      backgroundColor: 'rgba(56, 189, 248, 0.18)',
                      tension: 0.35,
                      fill: true,
                      pointRadius: 3,
                    },
                    {
                      label: right.username,
                      data: right.activityTrend,
                      borderColor: '#a855f7',
                      backgroundColor: 'rgba(168, 85, 247, 0.16)',
                      tension: 0.35,
                      fill: true,
                      pointRadius: 3,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { labels: { color: '#e2e8f0' } } },
                  scales: {
                    y: { grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#a1a1aa' } },
                    x: { grid: { display: false }, ticks: { color: '#a1a1aa' } },
                  },
                }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default ComparisonPage;
