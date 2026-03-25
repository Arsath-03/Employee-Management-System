const db = require('../config/database');

// Get employee summary report
exports.getEmployeeSummary = async (req, res) => {
    try {
        const [employees] = await db.query(`
            SELECT 
                department,
                COUNT(*) as total_employees,
                SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
                SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive,
                AVG(salary) as avg_salary,
                MIN(salary) as min_salary,
                MAX(salary) as max_salary
            FROM employees
            GROUP BY department
        `);

        const [total] = await db.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as total_active,
                AVG(salary) as overall_avg_salary
            FROM employees
        `);

        res.json({
            department_wise: employees,
            totals: total[0]
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

// Get attendance report
exports.getAttendanceReport = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        let query = `
            SELECT 
                e.id,
                e.first_name,
                e.last_name,
                e.department,
                COUNT(CASE WHEN a.status = 'present' THEN 1 END) as present_days,
                COUNT(CASE WHEN a.status = 'absent' THEN 1 END) as absent_days,
                COUNT(CASE WHEN a.status = 'late' THEN 1 END) as late_days,
                COUNT(CASE WHEN a.status = 'half-day' THEN 1 END) as half_days,
                SUM(a.overtime_hours) as total_overtime,
                ROUND(AVG(CASE 
                    WHEN a.check_in IS NOT NULL 
                    THEN TIME_TO_SEC(TIMEDIFF(a.check_in, '09:00:00'))/60 
                    ELSE 0 
                END), 2) as avg_late_minutes
            FROM employees e
            LEFT JOIN attendance a ON e.id = a.employee_id
        `;

        const params = [];
        if (start_date && end_date) {
            query += ` WHERE a.date BETWEEN ? AND ?`;
            params.push(start_date, end_date);
        }

        query += ` GROUP BY e.id`;

        const [rows] = await db.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

// Get payroll report
exports.getPayrollReport = async (req, res) => {
    try {
        const { month, year } = req.query;

        let query = `
            SELECT 
                p.month,
                e.department,
                COUNT(DISTINCT p.employee_id) as employee_count,
                SUM(p.basic_salary) as total_basic,
                SUM(p.allowances) as total_allowances,
                SUM(p.deductions) as total_deductions,
                SUM(p.net_salary) as total_net,
                SUM(CASE WHEN p.payment_status = 'paid' THEN p.net_salary ELSE 0 END) as total_paid,
                SUM(CASE WHEN p.payment_status = 'pending' THEN p.net_salary ELSE 0 END) as total_pending
            FROM payroll p
            JOIN employees e ON p.employee_id = e.id
        `;

        const params = [];
        if (month && year) {
            query += ` WHERE p.month = ?`;
            params.push(`${year}-${month}`);
        }

        query += ` GROUP BY e.department, p.month`;

        const [rows] = await db.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

// Get project report
exports.getProjectReport = async (req, res) => {
    try {
        const [projects] = await db.query(`
            SELECT 
                status,
                COUNT(*) as project_count,
                SUM(budget) as total_budget,
                AVG(budget) as avg_budget
            FROM projects
            GROUP BY status
        `);

        const [details] = await db.query(`
            SELECT 
                p.*,
                COUNT(ep.employee_id) as team_size,
                GROUP_CONCAT(CONCAT(e.first_name, ' ', e.last_name) SEPARATOR ', ') as team_members
            FROM projects p
            LEFT JOIN employee_projects ep ON p.id = ep.project_id
            LEFT JOIN employees e ON ep.employee_id = e.id
            GROUP BY p.id
        `);

        res.json({
            summary: projects,
            details: details
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

// Get department wise report
exports.getDepartmentReport = async (req, res) => {
    try {
        const [report] = await db.query(`
            SELECT 
                e.department,
                COUNT(DISTINCT e.id) as employee_count,
                AVG(e.salary) as avg_salary,
                SUM(e.salary) as total_salary_cost,
                COUNT(DISTINCT p.id) as projects_count,
                COUNT(DISTINCT CASE WHEN a.status = 'present' THEN a.id END) as total_present_days
            FROM employees e
            LEFT JOIN projects p ON e.department = p.project_name
            LEFT JOIN attendance a ON e.id = a.employee_id
            GROUP BY e.department
        `);

        res.json(report);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};