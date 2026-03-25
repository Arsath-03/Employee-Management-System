const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
    getAllProjects,
    getProjectById,
    createProject,
    updateProject,
    deleteProject,
    assignEmployee,
    removeEmployee,
    getProjectStats,
    getAvailableEmployees,
    getMyProjects,
    getMyActiveProjectsCount
} = require('../controllers/projectController');

// @route   GET /api/projects/stats
// @desc    Get project statistics
// @access  Private
router.get('/stats', auth, getProjectStats);

// @route   GET /api/projects
// @desc    Get all projects
// @access  Private
router.get('/', auth, getAllProjects);

// @route   GET /api/projects/:projectId/available
// @desc    Get available employees for project
// @access  Private
router.get('/:projectId/available', auth, getAvailableEmployees);

// @route   GET /api/projects/:id
// @desc    Get project by ID
// @access  Private
router.get('/:id', auth, getProjectById);

// @route   POST /api/projects
// @desc    Create project
// @access  Private
router.post('/', auth, createProject);

// @route   PUT /api/projects/:id
// @desc    Update project
// @access  Private
router.put('/:id', auth, updateProject);

// @route   DELETE /api/projects/:id
// @desc    Delete project
// @access  Private
router.delete('/:id', auth, deleteProject);

// @route   POST /api/projects/:projectId/assign
// @desc    Assign employee to project
// @access  Private
router.post('/:projectId/assign', auth, assignEmployee);

// @route   DELETE /api/projects/:projectId/assign/:employeeId
// @desc    Remove employee from project
// @access  Private
router.delete('/:projectId/assign/:employeeId', auth, removeEmployee);

const employeeAuth = require('../middleware/employeeAuth');

// @route   GET /api/projects/employee/my
// @desc    Get logged-in employee's projects
// @access  Private (Employee)
router.get('/employee/my', employeeAuth, getMyProjects);

// @route   GET /api/projects/employee/active-count
// @desc    Get active projects count for logged-in employee
// @access  Private (Employee)
router.get('/employee/active-count', employeeAuth, getMyActiveProjectsCount);

module.exports = router;