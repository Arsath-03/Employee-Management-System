const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const employeeAuth = require('../middleware/employeeAuth');
const db = require('../config/database');
const {
    getAllAttendance,
    getAttendanceById,
    getAttendanceByEmployee,
    getTodaysAttendance,
    getTodaysAttendanceSummary,
    markAttendance,
    updateAttendance,
    deleteAttendance,
    getAttendanceStats,
    getMyAttendance,
    getMyAttendanceSummary
} = require('../controllers/attendanceController');

// @route   GET /api/attendance/today/summary
// @desc    Get today's attendance summary
// @access  Private
router.get('/today/summary', auth, getTodaysAttendanceSummary);

// @route   GET /api/attendance/stats
// @desc    Get attendance statistics
// @access  Private
router.get('/stats', auth, getAttendanceStats);

// @route   GET /api/attendance/today
// @desc    Get today's attendance
// @access  Private
router.get('/today', auth, getTodaysAttendance);

// @route   GET /api/attendance/date
// @desc    Get attendance by specific date
// @access  Private
router.get('/date', auth, async (req, res) => {
    try {
        const { date } = req.query;
        
        if (!date) {
            return res.status(400).json({ msg: 'Date is required' });
        }
        
        console.log('Fetching attendance for date:', date);
        
        const [rows] = await db.query(`
            SELECT a.*, e.first_name, e.last_name, e.department, e.employee_id 
            FROM attendance a 
            JOIN employees e ON a.employee_id = e.id 
            WHERE a.date = ?
            ORDER BY a.check_in DESC
        `, [date]);
        
        res.json(rows);
    } catch (err) {
        console.error('Error in getAttendanceByDate:', err);
        res.status(500).json({ error: err.message });
    }
});

// @route   GET /api/attendance/employee/summary
// @desc    Get attendance summary for logged-in employee
// @access  Private (Employee)

router.get('/employee/summary', employeeAuth, getMyAttendanceSummary);

// @route   GET /api/attendance/employee/:employeeId
// @desc    Get attendance by employee ID
// @access  Private
router.get('/employee/:employeeId', auth, getAttendanceByEmployee);

// @route   GET /api/attendance
// @desc    Get all attendance records
// @access  Private
router.get('/', auth, getAllAttendance);

// @route   GET /api/attendance/:id
// @desc    Get attendance by ID
// @access  Private
router.get('/:id', auth, getAttendanceById);

// @route   POST /api/attendance
// @desc    Mark attendance
// @access  Private
router.post('/', auth, markAttendance);

// @route   PUT /api/attendance/:id
// @desc    Update attendance
// @access  Private
router.put('/:id', auth, updateAttendance);

// @route   DELETE /api/attendance/:id
// @desc    Delete attendance
// @access  Private
router.delete('/:id', auth, deleteAttendance);

// @route   GET /api/attendance/debug/today
// @desc    Debug route to check server date
// @access  Private
router.get('/debug/today', auth, async (req, res) => {
    try {
        const [result] = await db.query('SELECT CURDATE() as today');
        res.json({ 
            server_date: result[0].today,
            javascript_date: new Date().toISOString().split('T')[0]
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Employee routes (protected by employeeAuth)

// @route   GET /api/attendance/employee/my
// @desc    Get logged-in employee's attendance
// @access  Private (Employee)
router.get('/employee/my', employeeAuth, getMyAttendance);



module.exports = router;