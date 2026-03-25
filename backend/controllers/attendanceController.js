const db = require('../config/database');

// Get all attendance records
exports.getAllAttendance = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT a.*, e.first_name, e.last_name, e.department, e.employee_id 
            FROM attendance a 
            JOIN employees e ON a.employee_id = e.id 
            ORDER BY a.date DESC
        `);
        res.json(rows);
    } catch (err) {
        console.error('Error in getAllAttendance:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get attendance by ID
exports.getAttendanceById = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT a.*, e.first_name, e.last_name, e.department 
            FROM attendance a 
            JOIN employees e ON a.employee_id = e.id 
            WHERE a.id = ?
        `, [req.params.id]);
        
        if (rows.length === 0) {
            return res.status(404).json({ msg: 'Attendance record not found' });
        }
        res.json(rows[0]);
    } catch (err) {
        console.error('Error in getAttendanceById:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get attendance by employee ID
exports.getAttendanceByEmployee = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT * FROM attendance 
            WHERE employee_id = ? 
            ORDER BY date DESC
        `, [req.params.employeeId]);
        res.json(rows);
    } catch (err) {
        console.error('Error in getAttendanceByEmployee:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get today's attendance
exports.getTodaysAttendance = async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const [rows] = await db.query(`
            SELECT a.*, e.first_name, e.last_name, e.department, e.employee_id 
            FROM attendance a 
            JOIN employees e ON a.employee_id = e.id 
            WHERE a.date = ?
            ORDER BY a.check_in DESC
        `, [today]);
        res.json(rows);
    } catch (err) {
        console.error('Error in getTodaysAttendance:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get today's attendance summary - FIXED with not_marked field
// Get today's attendance summary - FIXED to show correct counts
exports.getTodaysAttendanceSummary = async (req, res) => {
    try {
        // Get counts for TODAY only
        const [summary] = await db.query(`
            SELECT 
                COUNT(DISTINCT CASE WHEN status = 'present' THEN employee_id END) as present_count,
                COUNT(DISTINCT CASE WHEN status = 'absent' THEN employee_id END) as absent_count,
                COUNT(DISTINCT CASE WHEN status = 'late' THEN employee_id END) as late_count,
                COUNT(DISTINCT CASE WHEN status = 'half-day' THEN employee_id END) as halfday_count,
                COUNT(DISTINCT employee_id) as total_marked
            FROM attendance 
            WHERE date = CURDATE()
        `);
        
        // Get total active employees
        const [total] = await db.query(`
            SELECT COUNT(*) as total_employees 
            FROM employees 
            WHERE status = 'active'
        `);
        
        const totalEmployees = total[0].total_employees || 0;
        const totalMarked = summary[0].total_marked || 0;
        
        const result = {
            present_count: summary[0].present_count || 0,
            absent_count: summary[0].absent_count || 0,
            late_count: summary[0].late_count || 0,
            halfday_count: summary[0].halfday_count || 0,
            total_marked: totalMarked,
            total_employees: totalEmployees,
            not_marked: totalEmployees - totalMarked
        };
        
        console.log('Today\'s attendance summary:', result);
        res.json(result);
        
    } catch (err) {
        console.error('Error in getTodaysAttendanceSummary:', err);
        res.status(500).json({ error: err.message });
    }
};
// Mark attendance - FIXED validation
exports.markAttendance = async (req, res) => {
    try {
        const { employee_id, date, check_in, check_out, status, overtime_hours, notes } = req.body;

        // Validate required fields
        if (!employee_id || !date || !status) {
            return res.status(400).json({ msg: 'Employee ID, date, and status are required' });
        }

        console.log('Marking attendance:', { employee_id, date, status });

        // Check if attendance already marked for this date
        const [existing] = await db.query(
            'SELECT * FROM attendance WHERE employee_id = ? AND date = ?',
            [employee_id, date]
        );

        if (existing.length > 0) {
            // Update existing record
            await db.query(
                `UPDATE attendance SET 
                    check_in = ?, 
                    check_out = ?, 
                    status = ?, 
                    overtime_hours = ?, 
                    notes = ? 
                 WHERE employee_id = ? AND date = ?`,
                [check_in || null, check_out || null, status, overtime_hours || 0, notes, employee_id, date]
            );
            
            res.json({ 
                msg: 'Attendance updated successfully',
                employee_id: employee_id,
                date: date
            });
        } else {
            // Insert new record
            const [result] = await db.query(
                `INSERT INTO attendance 
                 (employee_id, date, check_in, check_out, status, overtime_hours, notes) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [employee_id, date, check_in || null, check_out || null, status, overtime_hours || 0, notes]
            );

            res.json({ 
                msg: 'Attendance marked successfully', 
                id: result.insertId,
                employee_id: employee_id,
                date: date
            });
        }
    } catch (err) {
        console.error('Error in markAttendance:', err);
        res.status(500).json({ error: err.message });
    }
};

// Update attendance
// Update attendance - FIXED to handle duplicates properly
exports.updateAttendance = async (req, res) => {
    try {
        const { id } = req.params;
        const { date, check_in, check_out, status, overtime_hours, notes } = req.body;
        
        console.log('Updating attendance ID:', id);
        console.log('New data:', { date, status, check_in });
        
        // First, get the current record to know the employee_id
        const [current] = await db.query('SELECT * FROM attendance WHERE id = ?', [id]);
        
        if (current.length === 0) {
            return res.status(404).json({ msg: 'Attendance record not found' });
        }
        
        const employee_id = current[0].employee_id;
        const original_date = current[0].date;
        
        // If the date is being changed, check for duplicates at the new date
        if (date && date !== original_date) {
            const [existing] = await db.query(
                'SELECT id FROM attendance WHERE employee_id = ? AND date = ? AND id != ?',
                [employee_id, date, id]
            );
            
            if (existing.length > 0) {
                return res.status(400).json({ 
                    msg: 'Attendance already exists for this employee on the selected date' 
                });
            }
        }
        
        // Update the record
        const [result] = await db.query(
            `UPDATE attendance SET 
                date = ?, 
                check_in = ?, 
                check_out = ?, 
                status = ?, 
                overtime_hours = ?, 
                notes = ? 
             WHERE id = ?`,
            [date || original_date, check_in || null, check_out || null, status, overtime_hours || 0, notes, id]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ msg: 'Attendance record not found' });
        }
        
        // Get the updated record
        const [updated] = await db.query('SELECT * FROM attendance WHERE id = ?', [id]);
        
        console.log('Update successful:', updated[0]);
        
        res.json({ 
            msg: 'Attendance updated successfully',
            record: updated[0]
        });
        
    } catch (err) {
        console.error('Error in updateAttendance:', err);
        
        // Handle duplicate entry error specifically
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ 
                msg: 'Attendance already exists for this employee on this date' 
            });
        }
        
        res.status(500).json({ error: err.message });
    }
};

// Delete attendance
exports.deleteAttendance = async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM attendance WHERE id = ?', [req.params.id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ msg: 'Attendance record not found' });
        }
        
        res.json({ msg: 'Attendance record deleted successfully' });
    } catch (err) {
        console.error('Error in deleteAttendance:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get attendance statistics
exports.getAttendanceStats = async (req, res) => {
    try {
        const { month, year } = req.query;
        
        let query = `
            SELECT 
                e.id,
                e.first_name,
                e.last_name,
                COUNT(CASE WHEN a.status = 'present' THEN 1 END) as present_days,
                COUNT(CASE WHEN a.status = 'absent' THEN 1 END) as absent_days,
                COUNT(CASE WHEN a.status = 'late' THEN 1 END) as late_days,
                COUNT(CASE WHEN a.status = 'half-day' THEN 1 END) as half_days,
                SUM(a.overtime_hours) as total_overtime
            FROM employees e
            LEFT JOIN attendance a ON e.id = a.employee_id
        `;

        const params = [];
        
        if (month && year) {
            query += ` WHERE MONTH(a.date) = ? AND YEAR(a.date) = ?`;
            params.push(month, year);
        }
        
        query += ` GROUP BY e.id`;
        
        const [rows] = await db.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error('Error in getAttendanceStats:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get attendance for logged-in employee
// Get attendance for logged-in employee
exports.getMyAttendance = async (req, res) => {
    try {
        const employeeId = req.employee.id;
        const { month, year, limit } = req.query;
        
        let query = 'SELECT * FROM attendance WHERE employee_id = ?';
        const params = [employeeId];
        
        if (month && year) {
            query += ' AND MONTH(date) = ? AND YEAR(date) = ?';
            params.push(month, year);
        }
        
        query += ' ORDER BY date DESC';
        
        if (limit) {
            query += ' LIMIT ?';
            params.push(parseInt(limit));
        }
        
        const [rows] = await db.query(query, params);
        res.json(rows); // This should return an array - that's correct
    } catch (err) {
        console.error('Error in getMyAttendance:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get attendance summary for logged-in employee - FINAL FIX
// Get attendance summary for logged-in employee - WITH TYPE HANDLING
exports.getMyAttendanceSummary = async (req, res) => {
    try {
        const employeeId = req.employee.id;
        console.log('🔍 Employee ID from token (type):', employeeId, typeof employeeId);
        
        // Try with the ID as-is
        let [monthly] = await db.query(`
            SELECT 
                COUNT(CASE WHEN status = 'present' THEN 1 END) as present_count
            FROM attendance 
            WHERE employee_id = ? 
            AND MONTH(date) = MONTH(CURDATE())
            AND YEAR(date) = YEAR(CURDATE())
        `, [employeeId]);
        
        let [today] = await db.query(`
            SELECT * FROM attendance 
            WHERE employee_id = ? AND date = CURDATE()
        `, [employeeId]);
        
        // If no results, try numeric
        if ((!monthly || monthly.length === 0) && (!today || today.length === 0)) {
            const numericId = Number(employeeId);
            console.log('🔄 Trying numeric ID for attendance:', numericId);
            
            [monthly] = await db.query(`
                SELECT 
                    COUNT(CASE WHEN status = 'present' THEN 1 END) as present_count
                FROM attendance 
                WHERE employee_id = ? 
                AND MONTH(date) = MONTH(CURDATE())
                AND YEAR(date) = YEAR(CURDATE())
            `, [numericId]);
            
            [today] = await db.query(`
                SELECT * FROM attendance 
                WHERE employee_id = ? AND date = CURDATE()
            `, [numericId]);
        }
        
        const response = {
            monthly: { present_count: monthly[0]?.present_count || 0 },
            today: today[0] || null
        };
        
        console.log('✅ Sending attendance response:', response);
        res.json(response);
        
    } catch (err) {
        console.error('💥 Error:', err);
        res.status(500).json({ error: err.message });
    }
};