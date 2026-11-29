const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Gig = require('../models/Gig');
const Escrow = require('../models/Escrow');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Safe user attributes allowlist (protects reset/verify tokens, internal versions)
const SAFE_USER_SELECT = [
    '_id', 'name', 'username', 'email', 'role', 'avatar',
    'headline', 'companyName', 'isSuspended', 'verificationBadge',
    'isEmailVerified', 'isProfileComplete', 'walletBalance', 'createdAt'
].join(' ');

const STEP_UP_WINDOW_MS = 12 * 60 * 60 * 1000;

// Middleware to restrict access only to admins (and enforce step-up MFA when enrolled)
const adminOnly = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied. Admins only.' });
    }
    if (req.user.mfa?.enabled) {
        const verifiedAt = Number(req.auth?.mfaVerifiedAt || 0);
        if (!verifiedAt) {
            return res.status(403).json({
                success: false,
                code: 'MFA_REQUIRED',
                message: 'Two-factor authentication is required for admin actions.'
            });
        }
        if (Date.now() - verifiedAt > STEP_UP_WINDOW_MS) {
            return res.status(403).json({
                success: false,
                code: 'REAUTH_REQUIRED',
                message: 'Admin MFA verification expired. Please enter a fresh code.'
            });
        }
    }
    next();
};

// @desc    Get dashboard statistics for Admin
// @route   GET /api/admin/stats
// @access  Private (Admin Only)
router.get('/stats', protect, adminOnly, async (req, res, next) => {
    try {
        // User counts
        const totalUsers = await User.countDocuments({});
        const clientsCount = await User.countDocuments({ role: 'client' });
        const freelancersCount = await User.countDocuments({ role: 'freelancer' });

        // Gig counts
        const totalGigs = await Gig.countDocuments({});
        const openGigs = await Gig.countDocuments({ status: 'open' });
        const inProgressGigs = await Gig.countDocuments({ status: 'in-progress' });
        const completedGigs = await Gig.countDocuments({ status: 'completed' });
        const cancelledGigs = await Gig.countDocuments({ status: 'cancelled' });

        // Escrows calculation
        const escrows = await Escrow.find({});
        
        // Total Escrow Held (Sum of amount - releasedAmount for active escrows)
        const escrowHeld = escrows
            .filter(e => ['held', 'partially-released'].includes(e.status))
            .reduce((sum, e) => sum + (e.amount - e.releasedAmount), 0);

        // Platform Revenue (Honest representation: 5% calculated benchmark, not deducted from payouts)
        const totalReleased = escrows.reduce((sum, e) => sum + (e.releasedAmount || 0), 0);
        const PLATFORM_FEE_RATE = 0.05;
        const platformFeeCalculated = parseFloat((totalReleased * PLATFORM_FEE_RATE).toFixed(2));

        // Job Success Rate = Completed Gigs / (Completed + Cancelled)
        const totalFinalized = completedGigs + cancelledGigs;
        const jobSuccessRate = totalFinalized > 0 
            ? Math.round((completedGigs / totalFinalized) * 100) 
            : 100;

        res.status(200).json({
            success: true,
            data: {
                users: {
                    total: totalUsers,
                    clients: clientsCount,
                    freelancers: freelancersCount
                },
                gigs: {
                    total: totalGigs,
                    open: openGigs,
                    inProgress: inProgressGigs,
                    completed: completedGigs,
                    cancelled: cancelledGigs
                },
                payments: {
                    escrowHeld,
                    platformRevenue: platformFeeCalculated,
                    platformFeeCalculated,
                    platformFeeDeducted: 0,
                    platformFeeNote: 'Calculated as 5% of released funds. Not deducted from freelancer payouts.',
                    totalReleased
                },
                jobSuccessRate
            }
        });
    } catch (error) {
        return next(error);
    }
});

// @desc    Get list of all users
// @route   GET /api/admin/users
// @access  Private (Admin Only)
router.get('/users', protect, adminOnly, async (req, res, next) => {
    try {
        const users = await User.find({}).select(SAFE_USER_SELECT).sort({ createdAt: -1 });
        res.status(200).json({ success: true, count: users.length, data: users });
    } catch (error) {
        return next(error);
    }
});

// @desc    Toggle Verification Badge of a user
// @route   PUT /api/admin/users/:id/verify
// @access  Private (Admin Only)
router.put('/users/:id/verify', protect, adminOnly, async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID format' });
        }

        const user = await User.findById(req.params.id);
        
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const { identityStatus, technicalStatus, validUntil } = req.body || {};
        if (identityStatus || technicalStatus || validUntil !== undefined) {
            user.verification = user.verification || {};
            if (['pending', 'approved', 'revoked'].includes(identityStatus)) {
                user.verification.identityStatus = identityStatus;
            }
            if (['pending', 'approved', 'revoked'].includes(technicalStatus)) {
                user.verification.technicalStatus = technicalStatus;
            }
            user.verification.reviewedAt = new Date();
            user.verification.validUntil = validUntil ? new Date(validUntil) : null;
            const notExpired = !user.verification.validUntil || user.verification.validUntil > new Date();
            user.verificationBadge = notExpired && (
                user.verification.technicalStatus === 'approved' || user.verification.identityStatus === 'approved'
            );
        } else {
            user.verificationBadge = !user.verificationBadge;
            user.verification = {
                ...(user.verification || {}),
                technicalStatus: user.verificationBadge ? 'approved' : 'revoked',
                reviewedAt: new Date()
            };
        }
        await user.save();

        res.status(200).json({
            success: true,
            message: `User verification badge set to ${user.verificationBadge}`,
            data: {
                _id: user._id,
                verificationBadge: user.verificationBadge,
                verification: user.verification
            }
        });
    } catch (error) {
        return next(error);
    }
});

// @desc    Toggle user suspension status
// @route   PUT /api/admin/users/:id/suspend
// @access  Private (Admin Only)
router.put('/users/:id/suspend', protect, adminOnly, async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID format' });
        }

        const user = await User.findById(req.params.id);
        
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Admins cannot suspend themselves
        if (user._id.toString() === req.user._id.toString()) {
            return res.status(400).json({ success: false, message: 'Admins cannot suspend their own account' });
        }

        user.isSuspended = !user.isSuspended;
        if (user.isSuspended) {
            user.tokenVersion = (user.tokenVersion || 0) + 1;
            const RefreshToken = require('../models/RefreshToken');
            await RefreshToken.deleteMany({ user: user._id });
        }
        await user.save();

        if (user.isSuspended) {
            const io = req.app.get('io');
            if (io) {
                io.in(String(user._id)).disconnectSockets(true);
            }
        }

        res.status(200).json({
            success: true,
            message: `User account suspension set to ${user.isSuspended}`,
            data: { _id: user._id, isSuspended: user.isSuspended }
        });
    } catch (error) {
        return next(error);
    }
});

// @desc    Get all gigs in system
// @route   GET /api/admin/gigs
// @access  Private (Admin Only)
router.get('/gigs', protect, adminOnly, async (req, res, next) => {
    try {
        const gigs = await Gig.find({})
            .populate('client', 'username email')
            .populate('freelancer', 'username email')
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, count: gigs.length, data: gigs });
    } catch (error) {
        return next(error);
    }
});

// @desc    Get all escrows and transaction ledger for payment auditing
// @route   GET /api/admin/payments
// @access  Private (Admin Only)
router.get('/payments', protect, adminOnly, async (req, res, next) => {
    try {
        const escrows = await Escrow.find({})
            .populate('gig', 'title status budget')
            .populate('client', 'username')
            .populate('freelancer', 'username')
            .sort({ createdAt: -1 });

        const transactions = await Transaction.find({})
            .populate('user', 'username email role')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            data: {
                escrows,
                transactions
            }
        });
    } catch (error) {
        return next(error);
    }
});

module.exports = router;
