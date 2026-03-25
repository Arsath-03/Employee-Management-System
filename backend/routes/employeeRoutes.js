const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
    getAllEmployees,
    getEmployeeById,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    getDashboardStats
} = require('../controllers/employeeController');

// @route   GET /api/employees/stats
// @desc    Get dashboard statistics
// @access  Private
router.get('/stats', auth, getDashboardStats);

// @route   GET /api/employees
// @desc    Get all employees
// @access  Private
router.get('/', auth, getAllEmployees);

// @route   GET /api/employees/:id
// @desc    Get employee by ID
// @access  Private
router.get('/:id', auth, getEmployeeById);

// @route   POST /api/employees
// @desc    Add new employee
// @access  Private
router.post('/', auth, addEmployee);

// @route   PUT /api/employees/:id
// @desc    Update employee
// @access  Private
router.put('/:id', auth, updateEmployee);

// @route   DELETE /api/employees/:id
// @desc    Delete employee
// @access  Private
router.delete('/:id', auth, deleteEmployee);

module.exports = router;