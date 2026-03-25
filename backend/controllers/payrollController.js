const db = require("../config/database");

// Get all payroll records
// Get all payroll records
exports.getAllPayroll = async (req, res) => {
  try {
    const [rows] = await db.query(`
            SELECT p.*, 
                   e.first_name, 
                   e.last_name, 
                   e.department, 
                   e.employee_id 
            FROM payroll p 
            LEFT JOIN employees e ON p.employee_id = e.id 
            ORDER BY p.payment_date DESC, p.id DESC
        `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// Get payroll by ID
exports.getPayrollById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
            SELECT p.*, e.first_name, e.last_name, e.department, e.position
            FROM payroll p 
            JOIN employees e ON p.employee_id = e.id 
            WHERE p.id = ?
        `,
      [req.params.id],
    );

    if (rows.length === 0) {
      return res.status(404).json({ msg: "Payroll record not found" });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// Get payroll by employee
exports.getPayrollByEmployee = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
            SELECT * FROM payroll 
            WHERE employee_id = ? 
            ORDER BY payment_date DESC
        `,
      [req.params.employeeId],
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// Create payroll record
// Create payroll record
exports.createPayroll = async (req, res) => {
  try {
    const {
      employee_id,
      month,
      basic_salary,
      allowances,
      deductions,
      payment_date,
      payment_method,
      payment_status,
      notes,
    } = req.body;

    // Validate required fields
    if (!employee_id || !month || !basic_salary || !payment_date) {
      return res.status(400).json({ msg: "Missing required fields" });
    }

    // Validate month format (should be YYYY-MM)
    const monthRegex = /^\d{4}-\d{2}$/;
    if (!monthRegex.test(month)) {
      return res.status(400).json({ msg: "Month must be in YYYY-MM format" });
    }

    // Check if payroll already exists for this employee and month
    const [existing] = await db.query(
      "SELECT id FROM payroll WHERE employee_id = ? AND month = ?",
      [employee_id, month],
    );

    if (existing.length > 0) {
      return res
        .status(400)
        .json({
          msg: "Payroll record already exists for this employee and month",
        });
    }

    // Calculate net salary
    const net_salary =
      (parseFloat(basic_salary) || 0) +
      (parseFloat(allowances) || 0) -
      (parseFloat(deductions) || 0);

    const [result] = await db.query(
      `INSERT INTO payroll 
             (employee_id, month, basic_salary, allowances, deductions, net_salary, payment_date, payment_method, payment_status, notes) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        employee_id,
        month,
        basic_salary,
        allowances || 0,
        deductions || 0,
        net_salary,
        payment_date,
        payment_method || "bank",
        payment_status || "pending",
        notes || "",
      ],
    );

    res.json({
      msg: "Payroll record created successfully",
      id: result.insertId,
    });
  } catch (err) {
    console.error("Error creating payroll:", err);
    res.status(500).json({ error: err.message });
  }
};

// Update payroll record
exports.updatePayroll = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Recalculate net salary if basic, allowances, or deductions changed
    if (
      updates.basic_salary !== undefined ||
      updates.allowances !== undefined ||
      updates.deductions !== undefined
    ) {
      const [current] = await db.query("SELECT * FROM payroll WHERE id = ?", [
        id,
      ]);
      if (current.length > 0) {
        const basic = updates.basic_salary || current[0].basic_salary;
        const allowances = updates.allowances || current[0].allowances;
        const deductions = updates.deductions || current[0].deductions;
        updates.net_salary = basic + allowances - deductions;
      }
    }

    const [result] = await db.query("UPDATE payroll SET ? WHERE id = ?", [
      updates,
      id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ msg: "Payroll record not found" });
    }

    res.json({ msg: "Payroll record updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// Delete payroll record
exports.deletePayroll = async (req, res) => {
  try {
    const [result] = await db.query("DELETE FROM payroll WHERE id = ?", [
      req.params.id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ msg: "Payroll record not found" });
    }

    res.json({ msg: "Payroll record deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// Process bulk payroll
// Process bulk payroll
exports.processBulkPayroll = async (req, res) => {
  try {
    const { month, year, payment_date, payment_method } = req.body;

    // Validate input
    if (!month || !year || !payment_date) {
      return res
        .status(400)
        .json({ msg: "Month, year, and payment date are required" });
    }

    // Format month string
    const monthStr = `${year}-${month.padStart(2, "0")}`;

    // Get all active employees
    const [employees] = await db.query(
      'SELECT id, salary FROM employees WHERE status = "active"',
    );

    if (employees.length === 0) {
      return res.status(400).json({ msg: "No active employees found" });
    }

    const results = [];
    const errors = [];

    for (const emp of employees) {
      try {
        // Check if payroll already exists for this employee and month
        const [existing] = await db.query(
          "SELECT id FROM payroll WHERE employee_id = ? AND month = ?",
          [emp.id, monthStr],
        );

        if (existing.length === 0) {
          // Create new payroll record
          const [result] = await db.query(
            `INSERT INTO payroll 
                         (employee_id, month, basic_salary, allowances, deductions, net_salary, payment_date, payment_status, payment_method) 
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              emp.id,
              monthStr,
              emp.salary,
              0,
              0,
              emp.salary,
              payment_date,
              "pending",
              payment_method || "bank",
            ],
          );
          results.push(result.insertId);
        } else {
          // Update existing record
          await db.query(
            `UPDATE payroll SET 
                         basic_salary = ?, 
                         payment_date = ?, 
                         payment_method = ? 
                         WHERE employee_id = ? AND month = ?`,
            [
              emp.salary,
              payment_date,
              payment_method || "bank",
              emp.id,
              monthStr,
            ],
          );
          results.push(existing[0].id);
        }
      } catch (err) {
        errors.push({ employee: emp.id, error: err.message });
      }
    }

    res.json({
      msg: `Payroll processed for ${results.length} employees`,
      count: results.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
// Update payment status
exports.updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { payment_status } = req.body;

    const [result] = await db.query(
      "UPDATE payroll SET payment_status = ? WHERE id = ?",
      [payment_status, id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ msg: "Payroll record not found" });
    }

    res.json({ msg: "Payment status updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// Get payroll summary
exports.getPayrollSummary = async (req, res) => {
  try {
    const { month, year } = req.query;

    const [summary] = await db.query(
      `
            SELECT 
                COUNT(*) as total_employees,
                SUM(basic_salary) as total_basic,
                SUM(allowances) as total_allowances,
                SUM(deductions) as total_deductions,
                SUM(net_salary) as total_net,
                SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END) as paid_count,
                SUM(CASE WHEN payment_status = 'pending' THEN 1 ELSE 0 END) as pending_count
            FROM payroll 
            WHERE month = ?
        `,
      [`${year}-${month}`],
    );

    res.json(summary[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// Get payroll for logged-in employee
// Get payroll for logged-in employee
exports.getMyPayroll = async (req, res) => {
  try {
    const employeeId = req.employee.id;

    const [rows] = await db.query(
      `
            SELECT * FROM payroll 
            WHERE employee_id = ? 
            ORDER BY payment_date DESC
        `,
      [employeeId],
    );

    res.json(rows);
  } catch (err) {
    console.error("Error in getMyPayroll:", err);
    res.status(500).json({ error: err.message });
  }
};

// Get latest payroll for employee dashboard - WITH TYPE HANDLING
exports.getMyLatestPayroll = async (req, res) => {
  try {
    const employeeId = Number(req.employee.id);

    console.log("Employee ID:", employeeId);

    const [rows] = await db.query(`
      SELECT * FROM payroll 
      WHERE employee_id = ? 
      ORDER BY payment_date DESC 
      LIMIT 1
    `, [employeeId]);

    console.log("Result:", rows);

    if (rows.length > 0) {
      return res.json(rows[0]);
    } else {
      return res.json(null);
    }

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};