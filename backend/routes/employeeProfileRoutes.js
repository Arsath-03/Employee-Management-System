const express = require('express');
const router = express.Router();
const employeeAuth = require('../middleware/employeeAuth');
const {
    getMyProfile,
    updateMyProfile
} = require('../controllers/employeeProfileController');

// @route   GET /api/employee/profile
// @desc    Get logged-in employee's profile
// @access  Private (Employee)
router.get('/profile', employeeAuth, getMyProfile);

// @route   PUT /api/employee/profile
// @desc    Update logged-in employee's profile
// @access  Private (Employee)
router.put('/profile', employeeAuth, updateMyProfile);

module.exports = router;