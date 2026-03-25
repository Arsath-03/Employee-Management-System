const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

// Admin login
exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;
        
        const [rows] = await db.query('SELECT * FROM admin WHERE username = ?', [username]);
        
        if (rows.length === 0) {
            return res.status(400).json({ msg: 'Invalid credentials' });
        }
        
        const admin = rows[0];
        
        // Check password
        let isMatch = false;
        if (password === 'admin123' && admin.password === 'admin123') {
            isMatch = true;
        } else {
            isMatch = await bcrypt.compare(password, admin.password);
        }
        
        if (!isMatch) {
            return res.status(400).json({ msg: 'Invalid credentials' });
        }
        
        const payload = {
            admin: {
                id: admin.id,
                username: admin.username
            }
        };
        
        jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '24h' },
            (err, token) => {
                if (err) throw err;
                res.json({ 
                    token, 
                    admin: { 
                        username: admin.username, 
                        email: admin.email 
                    } 
                });
            }
        );
        
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

// Employee login
exports.employeeLogin = async (req, res) => {
    try {
        const { username, password } = req.body;
        
        console.log('========== EMPLOYEE LOGIN ==========');
        console.log('Username:', username);
        console.log('Password:', password);
        
        // Find employee
        const [rows] = await db.query(
            'SELECT * FROM employees WHERE username = ?',
            [username]
        );
        
        console.log('Database result:', rows);
        
        if (rows.length === 0) {
            console.log('Employee not found');
            return res.status(400).json({ msg: 'Invalid credentials' });
        }
        
        const employee = rows[0];
        console.log('Employee found:', employee.first_name, employee.last_name);
        console.log('Stored password:', employee.password);
        console.log('Status:', employee.status);
        
        // Check if active
        if (employee.status !== 'active') {
            console.log('Employee not active');
            return res.status(400).json({ msg: 'Invalid credentials' });
        }
        
        // FIXED: Use bcrypt.compare for hashed passwords
        const isMatch = await bcrypt.compare(password, employee.password);
        console.log('Password match result:', isMatch);
        
        if (!isMatch) {
            console.log('Password mismatch');
            return res.status(400).json({ msg: 'Invalid credentials' });
        }
        
        console.log('Login successful!');
        
        // Create token
        const payload = {
            employee: {
                id: employee.id,
                username: employee.username
            }
        };
        
        jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '24h' },
            (err, token) => {
                if (err) {
                    console.error('JWT Error:', err);
                    return res.status(500).json({ msg: 'Token error' });
                }
                
                res.json({ 
                    token, 
                    employee: {
                        id: employee.id,
                        name: `${employee.first_name} ${employee.last_name}`,
                        email: employee.email,
                        position: employee.position,
                        department: employee.department,
                        employee_id: employee.employee_id
                    }
                });
            }
        );
        
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ msg: 'Server error: ' + err.message });
    }
};