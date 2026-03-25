const db = require('../config/database');

// Get all projects
exports.getAllProjects = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT p.*, 
                   COUNT(ep.employee_id) as team_size,
                   GROUP_CONCAT(CONCAT(e.first_name, ' ', e.last_name) SEPARATOR ', ') as team_members
            FROM projects p
            LEFT JOIN employee_projects ep ON p.id = ep.project_id
            LEFT JOIN employees e ON ep.employee_id = e.id
            GROUP BY p.id
            ORDER BY p.created_at DESC
        `);
        res.json(rows);
    } catch (err) {
        console.error('Error in getAllProjects:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get project by ID
exports.getProjectById = async (req, res) => {
    try {
        const [project] = await db.query('SELECT * FROM projects WHERE id = ?', [req.params.id]);
        
        if (project.length === 0) {
            return res.status(404).json({ msg: 'Project not found' });
        }

        // Get team members with details
        const [team] = await db.query(`
            SELECT e.id, e.first_name, e.last_name, e.department, e.position, 
                   ep.role, ep.hours_allocated, ep.assigned_date
            FROM employee_projects ep
            JOIN employees e ON ep.employee_id = e.id
            WHERE ep.project_id = ?
            ORDER BY ep.assigned_date DESC
        `, [req.params.id]);

        const projectData = {
            ...project[0],
            team: team,
            team_size: team.length
        };

        res.json(projectData);
    } catch (err) {
        console.error('Error in getProjectById:', err);
        res.status(500).json({ error: err.message });
    }
};

// Create project
exports.createProject = async (req, res) => {
    try {
        const {
            project_name, description, start_date, end_date,
            status, budget, client_name
        } = req.body;

        // Validate required fields
        if (!project_name || !start_date) {
            return res.status(400).json({ msg: 'Project name and start date are required' });
        }

        const [result] = await db.query(
            `INSERT INTO projects 
             (project_name, description, start_date, end_date, status, budget, client_name) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [project_name, description, start_date, end_date || null, status || 'planned', budget || 0, client_name || null]
        );

        res.json({ 
            msg: 'Project created successfully', 
            id: result.insertId 
        });
    } catch (err) {
        console.error('Error in createProject:', err);
        res.status(500).json({ error: err.message });
    }
};

// Update project
exports.updateProject = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        
        // Remove fields that shouldn't be updated directly
        delete updates.id;
        delete updates.created_at;
        
        const [result] = await db.query('UPDATE projects SET ? WHERE id = ?', [updates, id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ msg: 'Project not found' });
        }
        
        res.json({ msg: 'Project updated successfully' });
    } catch (err) {
        console.error('Error in updateProject:', err);
        res.status(500).json({ error: err.message });
    }
};

// Delete project
exports.deleteProject = async (req, res) => {
    try {
        // First delete all employee assignments
        await db.query('DELETE FROM employee_projects WHERE project_id = ?', [req.params.id]);
        
        // Then delete the project
        const [result] = await db.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ msg: 'Project not found' });
        }
        
        res.json({ msg: 'Project deleted successfully' });
    } catch (err) {
        console.error('Error in deleteProject:', err);
        res.status(500).json({ error: err.message });
    }
};

// Assign employee to project with validation
exports.assignEmployee = async (req, res) => {
    try {
        const { projectId } = req.params;
        const { employee_id, role, hours_allocated } = req.body;

        // Check if project exists
        const [project] = await db.query('SELECT * FROM projects WHERE id = ?', [projectId]);
        if (project.length === 0) {
            return res.status(404).json({ msg: 'Project not found' });
        }

        // Check if employee exists and is active
        const [employee] = await db.query('SELECT * FROM employees WHERE id = ? AND status = "active"', [employee_id]);
        if (employee.length === 0) {
            return res.status(404).json({ msg: 'Employee not found or inactive' });
        }

        // Check if already assigned
        const [existing] = await db.query(
            'SELECT * FROM employee_projects WHERE project_id = ? AND employee_id = ?',
            [projectId, employee_id]
        );

        if (existing.length > 0) {
            return res.status(400).json({ msg: 'Employee already assigned to this project' });
        }

        // Assign employee
        const [result] = await db.query(
            `INSERT INTO employee_projects (project_id, employee_id, assigned_date, role, hours_allocated) 
             VALUES (?, ?, CURDATE(), ?, ?)`,
            [projectId, employee_id, role, hours_allocated]
        );

        // Check total team size after assignment
        const [teamCount] = await db.query(
            'SELECT COUNT(*) as total FROM employee_projects WHERE project_id = ?',
            [projectId]
        );

        res.json({ 
            msg: 'Employee assigned successfully', 
            id: result.insertId,
            team_size: teamCount[0].total,
            can_start: teamCount[0].total >= 2
        });
    } catch (err) {
        console.error('Error in assignEmployee:', err);
        res.status(500).json({ error: err.message });
    }
};

// Remove employee from project with validation
exports.removeEmployee = async (req, res) => {
    try {
        const { projectId, employeeId } = req.params;

        // Check current team size
        const [teamCount] = await db.query(
            'SELECT COUNT(*) as total FROM employee_projects WHERE project_id = ?',
            [projectId]
        );

        if (teamCount[0].total <= 2) {
            return res.status(400).json({ 
                msg: 'Cannot remove employee. Project must have at least 2 team members.' 
            });
        }

        const [result] = await db.query(
            'DELETE FROM employee_projects WHERE project_id = ? AND employee_id = ?',
            [projectId, employeeId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ msg: 'Assignment not found' });
        }

        res.json({ msg: 'Employee removed from project successfully' });
    } catch (err) {
        console.error('Error in removeEmployee:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get project statistics
exports.getProjectStats = async (req, res) => {
    try {
        const [stats] = await db.query(`
            SELECT 
                COUNT(*) as total_projects,
                SUM(CASE WHEN status = 'planned' THEN 1 ELSE 0 END) as planned,
                SUM(CASE WHEN status = 'in-progress' THEN 1 ELSE 0 END) as in_progress,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                SUM(CASE WHEN status = 'on-hold' THEN 1 ELSE 0 END) as on_hold,
                SUM(budget) as total_budget,
                AVG((
                    SELECT COUNT(*) 
                    FROM employee_projects ep 
                    WHERE ep.project_id = p.id
                )) as avg_team_size
            FROM projects p
        `);

        res.json(stats[0]);
    } catch (err) {
        console.error('Error in getProjectStats:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get available employees for project (not already assigned)
exports.getAvailableEmployees = async (req, res) => {
    try {
        const { projectId } = req.params;
        
        // Check if project exists
        const [project] = await db.query('SELECT * FROM projects WHERE id = ?', [projectId]);
        
        if (project.length === 0) {
            return res.status(404).json({ msg: 'Project not found' });
        }
        
        // Get all active employees who are NOT assigned to this project
        const [rows] = await db.query(`
            SELECT e.id, e.first_name, e.last_name, e.email, e.department, e.position, e.employee_id, e.status
            FROM employees e 
            WHERE e.status = 'active' 
            AND e.id NOT IN (
                SELECT employee_id 
                FROM employee_projects 
                WHERE project_id = ?
            )
            ORDER BY e.first_name
        `, [projectId]);
        
        res.json(rows);
    } catch (err) {
        console.error('Error in getAvailableEmployees:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get projects for logged-in employee
// Get projects for logged-in employee
exports.getMyProjects = async (req, res) => {
    try {
        const employeeId = req.employee.id;
        
        const [rows] = await db.query(`
            SELECT p.*, ep.role, ep.hours_allocated, ep.assigned_date
            FROM projects p
            JOIN employee_projects ep ON p.id = ep.project_id
            WHERE ep.employee_id = ?
            ORDER BY p.created_at DESC
        `, [employeeId]);
        
        res.json(rows);
    } catch (err) {
        console.error('Error in getMyProjects:', err);
        res.status(500).json({ error: err.message });
    }
};

// Get active projects count for employee
exports.getMyActiveProjectsCount = async (req, res) => {
    try {
        const employeeId = req.employee.id;
        
        const [rows] = await db.query(`
            SELECT COUNT(*) as count
            FROM employee_projects ep
            JOIN projects p ON p.id = ep.project_id
            WHERE ep.employee_id = ? AND p.status = 'in-progress'
        `, [employeeId]);
        
        res.json({ count: rows[0].count });
    } catch (err) {
        console.error('Error in getMyActiveProjectsCount:', err);
        res.status(500).json({ error: err.message });
    }
};