import { Task, User } from '../models/index.js';
import { body, validationResult } from 'express-validator';
import { asyncHandler } from '../middleware/errorHandler.js';
import config from '../config/config.js';

// Validation rules
export const taskValidation = [
    body('title')
        .trim()
        .isLength({ min: 1, max: 255 })
        .withMessage('Title is required and must be less than 255 characters'),
    
    body('description')
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Description must be less than 1000 characters'),
    
    body('priority')
        .isIn(Object.values(config.taskPriority))
        .withMessage('Invalid priority level'),
    
    body('status')
        .optional()
        .isIn(Object.values(config.taskStatus))
        .withMessage('Invalid status'),
    
    body('dueDate')
        .optional({ nullable: true })
        .isISO8601()
        .withMessage('Invalid due date format'),
    
    body('assignedTo')
        .optional({ nullable: true })
        .isInt({ min: 1 })
        .withMessage('Invalid assigned user')
];

export class TaskController {
    // List all tasks with filtering and pagination
    static index = asyncHandler(async (req, res) => {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || config.pagination.tasksPerPage;
        
        // Build filters
        const filters = {};
        if (req.query.status) filters.status = req.query.status;
        if (req.query.priority) filters.priority = req.query.priority;
        if (req.query.assignedTo) filters.assignedTo = parseInt(req.query.assignedTo);
        if (req.query.search) filters.search = req.query.search;
        if (req.query.dueDateFrom) filters.dueDateFrom = req.query.dueDateFrom;
        if (req.query.dueDateTo) filters.dueDateTo = req.query.dueDateTo;
        if (req.query.sortBy) filters.sortBy = req.query.sortBy;
        if (req.query.sortOrder) filters.sortOrder = req.query.sortOrder;

        // For members, only show their tasks
        if (req.user.role === config.userRoles.MEMBER) {
            filters.assignedTo = req.user.id;
        }

        // Get tasks and total count
        const [tasks, totalCount] = await Promise.all([
            Task.findAll(filters, page, limit),
            Task.getTotalCount(filters)
        ]);

        // Get users for filter dropdown (managers and admins only)
        let users = [];
        if (req.user.role !== config.userRoles.MEMBER) {
            users = await User.findAll(1, 100); // Get first 100 users
        }

        // Calculate pagination
        const totalPages = Math.ceil(totalCount / limit);
        const hasNextPage = page < totalPages;
        const hasPrevPage = page > 1;

        res.render('tasks/index', {
            title: 'Tasks',
            tasks,
            users,
            filters: req.query,
            pagination: {
                currentPage: page,
                totalPages,
                hasNextPage,
                hasPrevPage,
                totalCount
            },
            taskStatus: config.taskStatus,
            taskPriority: config.taskPriority
        });
    });

    // Show create task form
    static showCreate = asyncHandler(async (req, res) => {
        let users = [];
        
        // Only managers and admins can assign tasks to others
        if (req.user.role !== config.userRoles.MEMBER) {
            users = await User.findAll(1, 100);
        }

        res.render('tasks/create', {
            title: 'Create Task',
            users,
            taskStatus: config.taskStatus,
            taskPriority: config.taskPriority,
            error: req.session.error,
            success: req.session.success,
            oldInput: req.session.oldInput || {}
        });

        // Clear session messages
        delete req.session.error;
        delete req.session.success;
        delete req.session.oldInput;
    });

    // Create new task
    static create = asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            req.session.error = errors.array()[0].msg;
            req.session.oldInput = req.body;
            return res.redirect('/tasks/create');
        }

        const { title, description, priority, status, dueDate, assignedTo } = req.body;

        try {
            // Members can only assign tasks to themselves
            let finalAssignedTo = assignedTo;
            if (req.user.role === config.userRoles.MEMBER) {
                finalAssignedTo = req.user.id;
            }

            // Validate assigned user exists
            if (finalAssignedTo) {
                const assignedUser = await User.findById(finalAssignedTo);
                if (!assignedUser) {
                    req.session.error = 'Assigned user not found';
                    req.session.oldInput = req.body;
                    return res.redirect('/tasks/create');
                }
            }

            const taskId = await Task.create({
                title,
                description,
                priority,
                status: status || config.taskStatus.PENDING,
                dueDate: dueDate || null,
                assignedTo: finalAssignedTo || null,
                createdBy: req.user.id
            });

            req.session.success = 'Task created successfully';
            res.redirect(`/tasks/${taskId}`);
        } catch (error) {
            console.error('Task creation error:', error);
            req.session.error = 'An error occurred while creating the task';
            req.session.oldInput = req.body;
            res.redirect('/tasks/create');
        }
    });

    // Show task details
    static show = asyncHandler(async (req, res) => {
        const taskId = parseInt(req.params.id);
        const task = await Task.findById(taskId);

        if (!task) {
            return res.status(404).render('error', {
                title: 'Task Not Found',
                message: 'The requested task could not be found.',
                user: req.user
            });
        }

        // Check permissions for members
        if (req.user.role === config.userRoles.MEMBER) {
            if (task.assignedTo !== req.user.id && task.createdBy !== req.user.id) {
                return res.status(403).render('error', {
                    title: 'Access Denied',
                    message: 'You do not have permission to view this task.',
                    user: req.user
                });
            }
        }

        res.render('tasks/show', {
            title: `Task: ${task.title}`,
            task,
            taskStatus: config.taskStatus,
            taskPriority: config.taskPriority,
            success: req.session.success,
            error: req.session.error
        });

        // Clear session messages
        delete req.session.success;
        delete req.session.error;
    });

    // Show edit task form
    static showEdit = asyncHandler(async (req, res) => {
        const taskId = parseInt(req.params.id);
        const task = await Task.findById(taskId);

        if (!task) {
            return res.status(404).render('error', {
                title: 'Task Not Found',
                message: 'The requested task could not be found.',
                user: req.user
            });
        }

        // Check permissions
        if (req.user.role === config.userRoles.MEMBER) {
            if (task.assignedTo !== req.user.id && task.createdBy !== req.user.id) {
                return res.status(403).render('error', {
                    title: 'Access Denied',
                    message: 'You do not have permission to edit this task.',
                    user: req.user
                });
            }
        }

        let users = [];
        if (req.user.role !== config.userRoles.MEMBER) {
            users = await User.findAll(1, 100);
        }

        res.render('tasks/edit', {
            title: `Edit Task: ${task.title}`,
            task,
            users,
            taskStatus: config.taskStatus,
            taskPriority: config.taskPriority,
            error: req.session.error,
            success: req.session.success,
            oldInput: req.session.oldInput || {}
        });

        // Clear session messages
        delete req.session.error;
        delete req.session.success;
        delete req.session.oldInput;
    });

    // Update task
    static update = asyncHandler(async (req, res) => {
        const taskId = parseInt(req.params.id);
        const task = await Task.findById(taskId);

        if (!task) {
            return res.status(404).render('error', {
                title: 'Task Not Found',
                message: 'The requested task could not be found.',
                user: req.user
            });
        }

        // Check permissions
        if (req.user.role === config.userRoles.MEMBER) {
            if (task.assignedTo !== req.user.id && task.createdBy !== req.user.id) {
                return res.status(403).render('error', {
                    title: 'Access Denied',
                    message: 'You do not have permission to edit this task.',
                    user: req.user
                });
            }
        }

        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            req.session.error = errors.array()[0].msg;
            req.session.oldInput = req.body;
            return res.redirect(`/tasks/${taskId}/edit`);
        }

        const { title, description, priority, status, dueDate, assignedTo } = req.body;

        try {
            // Members can only update certain fields
            let updateData = { title, description, priority, status, dueDate };
            
            if (req.user.role !== config.userRoles.MEMBER) {
                // Only managers and admins can change assignment
                updateData.assignedTo = assignedTo || null;
                
                // Validate assigned user exists
                if (assignedTo) {
                    const assignedUser = await User.findById(assignedTo);
                    if (!assignedUser) {
                        req.session.error = 'Assigned user not found';
                        req.session.oldInput = req.body;
                        return res.redirect(`/tasks/${taskId}/edit`);
                    }
                }
            } else {
                // Keep original assignment for members
                updateData.assignedTo = task.assignedTo;
            }

            await Task.update(taskId, updateData);
            req.session.success = 'Task updated successfully';
            res.redirect(`/tasks/${taskId}`);
        } catch (error) {
            console.error('Task update error:', error);
            req.session.error = 'An error occurred while updating the task';
            req.session.oldInput = req.body;
            res.redirect(`/tasks/${taskId}/edit`);
        }
    });

    // Update task status (AJAX)
    static updateStatus = asyncHandler(async (req, res) => {
        const taskId = parseInt(req.params.id);
        const { status } = req.body;

        const task = await Task.findById(taskId);
        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        // Check permissions
        if (req.user.role === config.userRoles.MEMBER) {
            if (task.assignedTo !== req.user.id && task.createdBy !== req.user.id) {
                return res.status(403).json({ error: 'Permission denied' });
            }
        }

        if (!Object.values(config.taskStatus).includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        try {
            const updatedTask = await Task.updateStatus(taskId, status);
            res.json({ 
                success: true, 
                task: updatedTask,
                message: 'Task status updated successfully'
            });
        } catch (error) {
            console.error('Status update error:', error);
            res.status(500).json({ error: 'Failed to update task status' });
        }
    });

    // Delete task
    static delete = asyncHandler(async (req, res) => {
        const taskId = parseInt(req.params.id);
        const task = await Task.findById(taskId);

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        // Only admins, managers, and task creators can delete tasks
        if (req.user.role === config.userRoles.MEMBER && task.createdBy !== req.user.id) {
            return res.status(403).json({ error: 'Permission denied' });
        }

        try {
            await Task.delete(taskId);
            
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                res.json({ success: true, message: 'Task deleted successfully' });
            } else {
                req.session.success = 'Task deleted successfully';
                res.redirect('/tasks');
            }
        } catch (error) {
            console.error('Task deletion error:', error);
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                res.status(500).json({ error: 'Failed to delete task' });
            } else {
                req.session.error = 'An error occurred while deleting the task';
                res.redirect(`/tasks/${taskId}`);
            }
        }
    });

    // Get my tasks
    static myTasks = asyncHandler(async (req, res) => {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || config.pagination.tasksPerPage;

        const tasks = await Task.findByUser(req.user.id, page, limit);
        const totalCount = await Task.getTotalCount({ assignedTo: req.user.id });

        // Calculate pagination
        const totalPages = Math.ceil(totalCount / limit);
        const hasNextPage = page < totalPages;
        const hasPrevPage = page > 1;

        res.render('tasks/my-tasks', {
            title: 'My Tasks',
            tasks,
            pagination: {
                currentPage: page,
                totalPages,
                hasNextPage,
                hasPrevPage,
                totalCount
            },
            taskStatus: config.taskStatus,
            taskPriority: config.taskPriority
        });
    });

    // Get task statistics (AJAX)
    static getStatistics = asyncHandler(async (req, res) => {
        let userId = null;
        
        // For members, only show their statistics
        if (req.user.role === config.userRoles.MEMBER) {
            userId = req.user.id;
        }

        const stats = await Task.getStatistics(userId);
        res.json(stats);
    });

    // Get overdue tasks
    static getOverdueTasks = asyncHandler(async (req, res) => {
        const overdueTasks = await Task.getOverdueTasks();
        
        // Filter for members
        const filteredTasks = req.user.role === config.userRoles.MEMBER 
            ? overdueTasks.filter(task => task.assignedTo === req.user.id || task.createdBy === req.user.id)
            : overdueTasks;

        res.render('tasks/overdue', {
            title: 'Overdue Tasks',
            tasks: filteredTasks,
            taskStatus: config.taskStatus,
            taskPriority: config.taskPriority
        });
    });
}