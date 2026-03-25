const express = require('express');
const router = express.Router();

const employeeAuth = require('../middleware/employeeAuth');
const auth = require('../middleware/auth');

const {
    getAllPayroll,
    getPayrollById,
    getPayrollByEmployee,
    createPayroll,
    updatePayroll,
    deletePayroll,
    processBulkPayroll,
    updatePaymentStatus,
    getPayrollSummary,
    getMyPayroll,
    getMyLatestPayroll
} = require('../controllers/payrollController');

// @route   GET /api/payroll/summary
router.get('/summary', auth, getPayrollSummary);

// @route   POST /api/payroll/bulk
router.post('/bulk', auth, processBulkPayroll);

// ✅ IMPORTANT: specific routes FIRST
router.get('/employee/latest', employeeAuth, getMyLatestPayroll);
router.get('/employee/my', employeeAuth, getMyPayroll);

// ❗ dynamic route AFTER
router.get('/employee/:employeeId', auth, getPayrollByEmployee);

// Other routes
router.get('/', auth, getAllPayroll);
router.get('/:id', auth, getPayrollById);
router.post('/', auth, createPayroll);
router.put('/:id', auth, updatePayroll);
router.patch('/:id/status', auth, updatePaymentStatus);
router.delete('/:id', auth, deletePayroll);

module.exports = router;