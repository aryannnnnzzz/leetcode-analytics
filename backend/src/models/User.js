const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    totalSolved: {
        type: Number,
        default: 0
    },
    rating: {
        type: Number,
        default: 0
    },
    streak: {
        type: Number,
        default: 0
    },
    algorithmicElo: {
        type: Number,
        default: 1200
    },
    topicMastery: {
        type: Map,
        of: Number,
        default: new Map()
    },
    lastPracticed: {
        type: Map,
        of: Date,
        default: new Map()
    },
    spacedRepetitionQueue: [{
        titleSlug: String,
        title: String,
        difficulty: String,
        nextReviewDate: Date,
        interval: Number,
        easeFactor: Number
    }],
    lastUpdated: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('User', UserSchema);
