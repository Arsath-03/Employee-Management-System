CREATE DATABASE IF NOT EXISTS personnel_management;
USE personnel_management;

-- Admin table
CREATE TABLE admin (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Employees table
CREATE TABLE employees (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id VARCHAR(20) UNIQUE NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20),
    department VARCHAR(50),
    position VARCHAR(50),
    salary DECIMAL(10,2),
    hire_date DATE,
    address TEXT,
    emergency_contact VARCHAR(50),
    emergency_phone VARCHAR(20),
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Attendance table
CREATE TABLE attendance (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    date DATE NOT NULL,
    check_in TIME,
    check_out TIME,
    status ENUM('present', 'absent', 'late', 'half-day') DEFAULT 'present',
    overtime_hours DECIMAL(5,2) DEFAULT 0,
    notes TEXT,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    UNIQUE KEY unique_attendance (employee_id, date)
);

-- Payroll table
CREATE TABLE payroll (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    month YEAR,
    basic_salary DECIMAL(10,2),
    allowances DECIMAL(10,2) DEFAULT 0,
    deductions DECIMAL(10,2) DEFAULT 0,
    net_salary DECIMAL(10,2),
    payment_date DATE,
    payment_status ENUM('pending', 'paid') DEFAULT 'pending',
    payment_method VARCHAR(50),
    notes TEXT,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- Projects table
CREATE TABLE projects (
    id INT PRIMARY KEY AUTO_INCREMENT,
    project_name VARCHAR(100) NOT NULL,
    description TEXT,
    start_date DATE,
    end_date DATE,
    status ENUM('planned', 'in-progress', 'completed', 'on-hold') DEFAULT 'planned',
    budget DECIMAL(15,2),
    client_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Employee Projects assignment
CREATE TABLE employee_projects (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    project_id INT,
    assigned_date DATE,
    role VARCHAR(50),
    hours_allocated INT,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- Insert default admin (password: admin123)
INSERT INTO admin (username, password, email) VALUES 
('admin', '$2b$10$YourHashedPasswordHere', 'admin@system.com');

SELECT * FROM admin;
UPDATE admin SET password = 'admin123' WHERE username = 'admin';
select * from employees;  

DESCRIBE payroll;

-- If month column is DATE type, modify it to VARCHAR
ALTER TABLE payroll MODIFY COLUMN month VARCHAR(7);

DROP TABLE IF EXISTS attendance;

CREATE TABLE attendance (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    date DATE NOT NULL,
    check_in TIME,
    check_out TIME,
    status ENUM('present', 'absent', 'late', 'half-day') DEFAULT 'present',
    overtime_hours DECIMAL(5,2) DEFAULT 0,
    notes TEXT,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    UNIQUE KEY unique_attendance (employee_id, date)
);

SELECT * FROM attendance WHERE date = CURDATE();

SELECT id, username, password, first_name, last_name, status FROM employees;

SELECT * FROM employees;
SELECT * FROM employees WHERE username = 'arsath';
SELECT * FROM attendance WHERE employee_id = (SELECT id FROM employees WHERE username = 'arsath');

SELECT * FROM attendance WHERE employee_id = 3 AND date = CURDATE();

UPDATE employees SET password = 'arsath123' WHERE username = 'arsath';

SELECT id, username, password, status FROM employees WHERE username = 'arsath';
SELECT username, password FROM employees WHERE username = 'arsath';

select * from employees;

-- Add attendance records for employee ID 4
INSERT INTO attendance (employee_id, date, status, check_in, overtime_hours) VALUES 
(4, CURDATE(), 'present', '09:00:00', 0),
(4, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'present', '09:00:00', 0),
(4, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'present', '08:30:00', 1.5),
(4, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'absent', NULL, 0),
(4, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'present', '09:15:00', 0),
(4, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'present', '09:00:00', 0),
(4, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'late', '09:30:00', 0);

-- Skip today's date (already exists), add other dates:

-- Add attendance for yesterday (March 11)
INSERT INTO attendance (employee_id, date, status, check_in, overtime_hours) 
VALUES (4, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'present', '09:00:00', 0);

-- Add attendance for 2 days ago (March 10)
INSERT INTO attendance (employee_id, date, status, check_in, overtime_hours) 
VALUES (4, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'present', '08:30:00', 1.5);

-- Add attendance for 3 days ago (March 9)
INSERT INTO attendance (employee_id, date, status, check_in, overtime_hours) 
VALUES (4, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'absent', NULL, 0);

-- Add attendance for 4 days ago (March 8)
INSERT INTO attendance (employee_id, date, status, check_in, overtime_hours) 
VALUES (4, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'present', '09:15:00', 0);

-- Add attendance for 5 days ago (March 7)
INSERT INTO attendance (employee_id, date, status, check_in, overtime_hours) 
VALUES (4, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'present', '09:00:00', 0);

-- Add attendance for 6 days ago (March 6)
INSERT INTO attendance (employee_id, date, status, check_in, overtime_hours) 
VALUES (4, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'late', '09:30:00', 0);

SELECT * FROM attendance WHERE date = CURDATE();
DELETE FROM attendance WHERE employee_id IS NULL OR date IS NULL;

SELECT * FROM attendance WHERE date = CURDATE();

-- Check if employee exists
SELECT * FROM employees WHERE username = 'absal';

-- Check attendance for today
SELECT * FROM attendance WHERE employee_id = 4 AND date = CURDATE();

-- Check payroll records
SELECT * FROM payroll WHERE employee_id = 4 ORDER BY payment_date DESC;

SELECT id, employee_id, first_name, last_name FROM employees WHERE username = 'arsath';

SELECT * FROM attendance WHERE employee_id = (SELECT id FROM employees WHERE username = 'arsath');

SELECT * FROM payroll WHERE employee_id = (SELECT id FROM employees WHERE username = 'arsath');

SELECT * FROM payroll;

-- Update the NULL employee_id to 4
UPDATE payroll SET employee_id = 4 WHERE id = 3;

-- Verify the fix
SELECT * FROM payroll WHERE employee_id = 4;

-- Delete the NULL record (optional)
DELETE FROM payroll WHERE employee_id IS NULL;

-- Add a proper payroll record for employee 4
INSERT INTO payroll (employee_id, month, basic_salary, allowances, deductions, net_salary, payment_date, payment_status, payment_method) 
VALUES (4, DATE_FORMAT(CURDATE(), '%Y-%m'), 50000, 5000, 2000, 53000, CURDATE(), 'paid', 'bank');

SELECT * FROM payroll WHERE employee_id = 4;
SELECT DISTINCT employee_id FROM payroll;
SELECT * FROM payroll;

SELECT id, employee_id, CAST(employee_id AS CHAR) as id_string, 
       month, net_salary 
FROM payroll 
WHERE employee_id = 4;
