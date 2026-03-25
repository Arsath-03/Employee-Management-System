const db = require('../config/database');

// Get employee profile
exports.getMyProfile = async (req, res) => {
    try {
        const employeeId = req.employee.id;
        
        const [rows] = await db.query(`
            SELECT id, employee_id, first_name, last_name, email, phone, 
                   department, position, salary, hire_date, address, 
                   emergency_contact, emergency_phone, status
            FROM employees 
            WHERE id = ?
        `, [employeeId]);
        
        if (rows.length === 0) {
            return res.status(404).json({ msg: 'Employee not found' });
        }
        
        res.json(rows[0]);
    } catch (err) {
        console.error('Error in getMyProfile:', err);
        res.status(500).json({ error: err.message });
    }
};

// Update employee profile (limited fields)
exports.updateMyProfile = async (req, res) => {
    try {
        const employeeId = req.employee.id;
        const { phone, address, emergency_contact, emergency_phone } = req.body;
        
        await db.query(
            `UPDATE employees SET 
                phone = ?, 
                address = ?, 
                emergency_contact = ?, 
                emergency_phone = ? 
             WHERE id = ?`,
            [phone, address, emergency_contact, emergency_phone, employeeId]
        );
        
        res.json({ msg: 'Profile updated successfully' });
    } catch (err) {
        console.error('Error in updateMyProfile:', err);
        res.status(500).json({ error: err.message });
    }
};