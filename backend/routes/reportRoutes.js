const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
    getEmployeeSummary,
    getAttendanceReport,
    getPayrollReport,
    getProjectReport,
    getDepartmentReport
} = require('../controllers/reportController');

// @route   GET /api/reports/employees
// @desc    Get employee summary report
// @access  Private
router.get('/employees', auth, getEmployeeSummary);

// @route   GET /api/reports/attendance
// @desc    Get attendance report
// @access  Private
router.get('/attendance', auth, getAttendanceReport);

// @route   GET /api/reports/payroll
// @desc    Get payroll report
// @access  Private
router.get('/payroll', auth, getPayrollReport);

// @route   GET /api/reports/projects
// @desc    Get project report
// @access  Private
router.get('/projects', auth, getProjectReport);

// @route   GET /api/reports/departments
// @desc    Get department wise report
// @access  Private
router.get('/departments', auth, getDepartmentReport);

module.exports = router;