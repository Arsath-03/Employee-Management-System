const express = require('express');
const router = express.Router();
const { login, employeeLogin } = require('../controllers/authController');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');


// @route   POST /api/auth/login
// @desc    Authenticate admin & get token
// @access  Public
router.post('/login', login);

// @route   POST /api/auth/employee-login
// @desc    Authenticate employee & get token
// @access  Public
router.post('/employee-login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validate input
        if (!username || !password) {
            return res.status(400).json({ msg: 'Please enter all fields' });
        }

        // FIXED: Search by username column, not employee_id
        const [users] = await db.query(
            'SELECT * FROM employees WHERE username = ? AND status = "active"',
            [username]
        );

        if (users.length === 0) {
            return res.status(400).json({ msg: 'Invalid credentials' });
        }

        const user = users[0];

        // Validate password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ msg: 'Invalid credentials' });
        }

        // Create token
        const payload = {
            employee: {
                id: user.id,
                employee_id: user.employee_id,
                name: `${user.first_name} ${user.last_name}`,
                position: user.position,
                department: user.department
            }
        };

        jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '8h' },
            (err, token) => {
                if (err) throw err;
                res.json({
                    token,
                    employee: {
                        id: user.id,
                        employee_id: user.employee_id,
                        name: `${user.first_name} ${user.last_name}`,
                        position: user.position,
                        department: user.department,
                        email: user.email
                    }
                });
            }
        );
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: err.message });
    }
});


// TEMPORARY TEST ROUTE - REMOVE AFTER DEBUGGING
router.post('/test-employee', async (req, res) => {
    try {
        const { username } = req.body;
        const db = require('../config/database');
        
        // FIXED: Also search by username here
        const [rows] = await db.query('SELECT * FROM employees WHERE username = ?', [username]);
        
        if (rows.length === 0) {
            return res.json({ exists: false, message: 'Employee not found' });
        }
        
        const employee = rows[0];
        res.json({
            exists: true,
            id: employee.id,
            username: employee.username,
            name: `${employee.first_name} ${employee.last_name}`,
            status: employee.status,
            password_in_db: employee.password,
            password_type: employee.password.startsWith('$2b$') ? 'bcrypt_hash' : 'plain_text'
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;