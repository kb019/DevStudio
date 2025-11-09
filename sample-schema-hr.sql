-- ========================================
-- Company HR Database Schema
-- Employee management system
-- ========================================

-- Departments table
CREATE TABLE departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  code VARCHAR(20) NOT NULL UNIQUE,
  description TEXT,
  manager_id INTEGER,
  location VARCHAR(100),
  budget DECIMAL(12, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Employees table
CREATE TABLE employees (
  id SERIAL PRIMARY KEY,
  employee_code VARCHAR(20) NOT NULL UNIQUE,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(20),
  department_id INTEGER NOT NULL,
  job_title VARCHAR(100) NOT NULL,
  manager_id INTEGER,
  hire_date DATE NOT NULL,
  salary DECIMAL(10, 2) NOT NULL,
  employment_type VARCHAR(20) DEFAULT 'full-time',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  FOREIGN KEY (manager_id) REFERENCES employees(id) ON DELETE SET NULL
);

-- Add manager foreign key to departments (after employees table exists)
ALTER TABLE departments
ADD CONSTRAINT fk_dept_manager 
FOREIGN KEY (manager_id) REFERENCES employees(id) ON DELETE SET NULL;

-- Projects table
CREATE TABLE projects (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  department_id INTEGER NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  budget DECIMAL(12, 2),
  status VARCHAR(20) DEFAULT 'active',
  priority VARCHAR(20) DEFAULT 'medium',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT
);

-- Employee Projects (Many-to-Many)
CREATE TABLE employee_projects (
  employee_id INTEGER NOT NULL,
  project_id INTEGER NOT NULL,
  role VARCHAR(100),
  hours_allocated INTEGER,
  start_date DATE NOT NULL,
  end_date DATE,
  PRIMARY KEY (employee_id, project_id),
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- Attendance table
CREATE TABLE attendance (
  id SERIAL PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  date DATE NOT NULL,
  check_in TIME,
  check_out TIME,
  status VARCHAR(20) DEFAULT 'present',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  UNIQUE(employee_id, date)
);

-- Leave Requests table
CREATE TABLE leave_requests (
  id SERIAL PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  leave_type VARCHAR(50) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_days INTEGER NOT NULL,
  reason TEXT,
  status VARCHAR(20) DEFAULT 'pending',
  approved_by INTEGER,
  approved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (approved_by) REFERENCES employees(id) ON DELETE SET NULL
);

-- Performance Reviews table
CREATE TABLE performance_reviews (
  id SERIAL PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  reviewer_id INTEGER NOT NULL,
  review_period VARCHAR(50) NOT NULL,
  review_date DATE NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  strengths TEXT,
  areas_for_improvement TEXT,
  goals TEXT,
  comments TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES employees(id) ON DELETE RESTRICT
);

-- Payroll table
CREATE TABLE payroll (
  id SERIAL PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  pay_period_start DATE NOT NULL,
  pay_period_end DATE NOT NULL,
  base_salary DECIMAL(10, 2) NOT NULL,
  bonuses DECIMAL(10, 2) DEFAULT 0,
  deductions DECIMAL(10, 2) DEFAULT 0,
  net_pay DECIMAL(10, 2) NOT NULL,
  payment_date DATE NOT NULL,
  payment_method VARCHAR(50),
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE RESTRICT
);

-- Indexes
CREATE INDEX idx_employees_dept ON employees(department_id);
CREATE INDEX idx_employees_manager ON employees(manager_id);
CREATE INDEX idx_projects_dept ON projects(department_id);
CREATE INDEX idx_attendance_emp_date ON attendance(employee_id, date);
CREATE INDEX idx_leave_requests_emp ON leave_requests(employee_id);
CREATE INDEX idx_payroll_emp_period ON payroll(employee_id, pay_period_start);

-- ========================================
-- EXAMPLE QUERIES FOR ALL OPERATIONS
-- ========================================

-- SELECT: Get all employees with their department
-- SELECT e.employee_code, e.first_name, e.last_name, e.job_title, d.name as department
-- FROM employees e
-- JOIN departments d ON e.department_id = d.id
-- WHERE e.is_active = true
-- ORDER BY d.name, e.last_name;

-- JOIN: Employees with their managers
-- SELECT 
--   e.first_name || ' ' || e.last_name as employee_name,
--   e.job_title,
--   m.first_name || ' ' || m.last_name as manager_name,
--   d.name as department
-- FROM employees e
-- LEFT JOIN employees m ON e.manager_id = m.id
-- JOIN departments d ON e.department_id = d.id;

-- Complex JOIN: Project assignments with employee details
-- SELECT 
--   p.name as project_name,
--   p.status,
--   e.first_name || ' ' || e.last_name as employee_name,
--   ep.role,
--   ep.hours_allocated,
--   d.name as department
-- FROM projects p
-- JOIN employee_projects ep ON p.id = ep.project_id
-- JOIN employees e ON ep.employee_id = e.id
-- JOIN departments d ON e.department_id = d.id
-- WHERE p.status = 'active';

-- Aggregation: Department statistics
-- SELECT 
--   d.name as department,
--   COUNT(e.id) as employee_count,
--   AVG(e.salary) as avg_salary,
--   SUM(e.salary) as total_payroll
-- FROM departments d
-- LEFT JOIN employees e ON d.id = e.department_id AND e.is_active = true
-- GROUP BY d.id, d.name
-- ORDER BY employee_count DESC;

-- INSERT: Add new employee
-- INSERT INTO employees (employee_code, first_name, last_name, email, department_id, job_title, hire_date, salary)
-- VALUES ('EMP001', 'John', 'Smith', 'john.smith@company.com', 1, 'Software Engineer', '2025-01-01', 75000.00);

-- UPDATE: Give salary increase
-- UPDATE employees
-- SET salary = salary * 1.10, updated_at = CURRENT_TIMESTAMP
-- WHERE department_id = 2 AND performance_rating >= 4;

-- UPDATE: Approve leave request
-- UPDATE leave_requests
-- SET status = 'approved', approved_by = 1, approved_at = CURRENT_TIMESTAMP
-- WHERE id = 5;

-- DELETE: Remove old attendance records
-- DELETE FROM attendance
-- WHERE date < CURRENT_DATE - INTERVAL '2 years';

-- Subquery: Find employees earning above department average
-- SELECT e.first_name, e.last_name, e.salary, d.name as department
-- FROM employees e
-- JOIN departments d ON e.department_id = d.id
-- WHERE e.salary > (
--   SELECT AVG(salary)
--   FROM employees
--   WHERE department_id = e.department_id
-- );

-- CTE: Top performers with their projects
-- WITH top_performers AS (
--   SELECT employee_id, AVG(rating) as avg_rating
--   FROM performance_reviews
--   GROUP BY employee_id
--   HAVING AVG(rating) >= 4.5
-- )
-- SELECT 
--   e.first_name || ' ' || e.last_name as employee_name,
--   tp.avg_rating,
--   COUNT(ep.project_id) as active_projects
-- FROM top_performers tp
-- JOIN employees e ON tp.employee_id = e.id
-- LEFT JOIN employee_projects ep ON e.id = ep.employee_id
-- GROUP BY e.id, e.first_name, e.last_name, tp.avg_rating;

-- Window Function: Salary ranking within department
-- SELECT 
--   first_name,
--   last_name,
--   department_id,
--   salary,
--   RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) as salary_rank,
--   AVG(salary) OVER (PARTITION BY department_id) as dept_avg_salary
-- FROM employees
-- WHERE is_active = true;

-- ========================================
-- AI QUERY PROMPTS TO TRY:
-- ========================================
-- 1. "Show me all employees who have been with the company for more than 2 years"
-- 2. "Get department-wise headcount and total salary budget"
-- 3. "Find employees who are working on more than 3 active projects"
-- 4. "List all pending leave requests with employee and manager details"
-- 5. "Show employees with above-average performance ratings in their department"
-- 6. "Get the top 5 highest paid employees with their department and job title"
-- 7. "Find departments with no active projects"
-- 8. "Show attendance summary for the current month by department"
-- 9. "List all employees who report directly to department managers"
-- 10. "Get quarterly payroll summary by department"
