const db = require('../config/database');
const bcrypt = require('bcryptjs');

// Get dashboard stats
// Get dashboard stats
// Get dashboard stats
// Get dashboard stats
// Get dashboard stats - FIXED
// Get dashboard stats - FIXED to count ONLY today's present employees
exports.getDashboardStats = async (req, res) => {
    try {
        console.log('Fetching dashboard stats...');
        
        // Total active employees
        const [totalEmployees] = await db.query('SELECT COUNT(*) as total FROM employees WHERE status = "active"');
        console.log('Total employees:', totalEmployees[0].total);
        
        // IMPORTANT FIX: Count ONLY employees with status = 'present' for TODAY only
        const [attendanceResult] = await db.query(
            `SELECT COUNT(DISTINCT employee_id) as present_today 
             FROM attendance 
             WHERE date = CURDATE() AND status = 'present'`
        );
        console.log('Present today (should be 1):', attendanceResult[0].present_today);
        
        // Count absent for today
        const [absentResult] = await db.query(
            `SELECT COUNT(DISTINCT employee_id) as absent_today 
             FROM attendance 
             WHERE date = CURDATE() AND status = 'absent'`
        );
        console.log('Absent today (should be 1):', absentResult[0].absent_today);
        
        // Active projects
        const [activeProjects] = await db.query('SELECT COUNT(*) as total FROM projects WHERE status = "in-progress"');
        
        // Pending payroll
        const [pendingPayroll] = await db.query(
            'SELECT COUNT(*) as total FROM payroll WHERE payment_status = "pending"'
        );

        const stats = {
            totalEmployees: totalEmployees[0].total || 0,
            presentToday: attendanceResult[0].present_today || 0,
            activeProjects: activeProjects[0].total || 0,
            pendingPayroll: pendingPayroll[0].total || 0
        };
        
        console.log('Dashboard stats for TODAY:', stats);
        res.json(stats);
        
    } catch (err) {
        console.error('Error in getDashboardStats:', err);
        res.status(500).json({ error: err.message });
    }
};
// Get all employees
exports.getAllEmployees = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id, employee_id, first_name, last_name, email, phone, department, position, salary, status FROM employees');
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

// Get employee by ID
exports.getEmployeeById = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM employees WHERE id = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ msg: 'Employee not found' });
        }
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

// Add new employee
exports.addEmployee = async (req, res) => {
    try {
        const {
            first_name, last_name, email, phone, department,
            position, salary, hire_date, address, emergency_contact,
            emergency_phone, username, password
        } = req.body;

        // Check if username or email exists
        const [existing] = await db.query(
            'SELECT * FROM employees WHERE username = ? OR email = ?',
            [username, email]
        );
        
        if (existing.length > 0) {
            return res.status(400).json({ msg: 'Username or email already exists' });
        }

        // Generate employee ID
        const employee_id = 'EMP' + Date.now().toString().slice(-8);
        
        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const [result] = await db.query(
            `INSERT INTO employees (employee_id, first_name, last_name, email, phone, 
             department, position, salary, hire_date, address, emergency_contact, 
             emergency_phone, username, password) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [employee_id, first_name, last_name, email, phone, department,
             position, salary, hire_date, address, emergency_contact,
             emergency_phone, username, hashedPassword]
        );

        res.json({ 
            msg: 'Employee added successfully', 
            employee_id: employee_id,
            id: result.insertId 
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

// Update employee
// Update employee
exports.updateEmployee = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        
        // Remove fields that shouldn't be updated directly
        delete updates.id;
        delete updates.employee_id;
        delete updates.created_at;
        
        // If password is being updated, hash it
        if (updates.password) {
            const salt = await bcrypt.genSalt(10);
            updates.password = await bcrypt.hash(updates.password, salt);
        }
        
        const [result] = await db.query('UPDATE employees SET ? WHERE id = ?', [updates, id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ msg: 'Employee not found' });
        }
        
        res.json({ msg: 'Employee updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

// Delete employee
exports.deleteEmployee = async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM employees WHERE id = ?', [req.params.id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ msg: 'Employee not found' });
        }
        
        res.json({ msg: 'Employee deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

// Get employee by ID
exports.getEmployeeById = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM employees WHERE id = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ msg: 'Employee not found' });
        }
        // Don't send password hash to frontend
        delete rows[0].password;
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};