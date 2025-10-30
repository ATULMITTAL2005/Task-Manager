import { executeQuery } from '../config/database.js';
import config from '../config/config.js';

export class Task {
    constructor(taskData) {
        this.id = taskData.id;
        this.title = taskData.title;
        this.description = taskData.description;
        this.priority = taskData.priority || config.taskPriority.MEDIUM;
        this.status = taskData.status || config.taskStatus.PENDING;
        this.dueDate = taskData.due_date;
        this.assignedTo = taskData.assigned_to;
        this.createdBy = taskData.created_by;
        this.createdAt = taskData.created_at;
        this.updatedAt = taskData.updated_at;
        
        // Populated fields
        this.assignedUser = taskData.assigned_user;
        this.createdByUser = taskData.created_by_user;
    }

    // Create a new task
    static async create(taskData) {
        const { title, description, priority, status, dueDate, assignedTo, createdBy } = taskData;
        
        const query = `
            INSERT INTO tasks (title, description, priority, status, due_date, assigned_to, created_by, created_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
        `;
        
        const result = await executeQuery(query, [
            title, 
            description, 
            priority || config.taskPriority.MEDIUM,
            status || config.taskStatus.PENDING,
            dueDate,
            assignedTo,
            createdBy
        ]);
        
        return result.insertId;
    }

    // Find task by ID with user details
    static async findById(id) {
        const query = `
            SELECT t.*, 
                   au.username as assigned_user, au.email as assigned_email,
                   cu.username as created_by_user, cu.email as created_by_email
            FROM tasks t
            LEFT JOIN users au ON t.assigned_to = au.id
            LEFT JOIN users cu ON t.created_by = cu.id
            WHERE t.id = ?
        `;
        
        const results = await executeQuery(query, [id]);
        return results.length > 0 ? new Task(results[0]) : null;
    }

    // Get all tasks with filtering and pagination
    static async findAll(filters = {}, page = 1, limit = config.pagination.tasksPerPage) {
        const offset = (page - 1) * limit;
        let query = `
            SELECT t.*, 
                   au.username as assigned_user, au.email as assigned_email,
                   cu.username as created_by_user, cu.email as created_by_email
            FROM tasks t
            LEFT JOIN users au ON t.assigned_to = au.id
            LEFT JOIN users cu ON t.created_by = cu.id
            WHERE 1 = 1
        `;
        
        const params = [];
        
        // Apply filters
        if (filters.status) {
            query += ' AND t.status = ?';
            params.push(filters.status);
        }
        
        if (filters.priority) {
            query += ' AND t.priority = ?';
            params.push(filters.priority);
        }
        
        if (filters.assignedTo) {
            query += ' AND t.assigned_to = ?';
            params.push(filters.assignedTo);
        }
        
        if (filters.createdBy) {
            query += ' AND t.created_by = ?';
            params.push(filters.createdBy);
        }
        
        if (filters.dueDateFrom) {
            query += ' AND t.due_date >= ?';
            params.push(filters.dueDateFrom);
        }
        
        if (filters.dueDateTo) {
            query += ' AND t.due_date <= ?';
            params.push(filters.dueDateTo);
        }
        
        if (filters.search) {
            query += ' AND (t.title LIKE ? OR t.description LIKE ?)';
            const searchTerm = `%${filters.search}%`;
            params.push(searchTerm, searchTerm);
        }
        
        // Apply sorting
        const sortBy = filters.sortBy || 'created_at';
        const sortOrder = filters.sortOrder || 'DESC';
        query += ` ORDER BY t.${sortBy} ${sortOrder}`;
        
        // Apply pagination
        query += ' LIMIT ? OFFSET ?';
        params.push(limit, offset);
        
        const results = await executeQuery(query, params);
        return results.map(task => new Task(task));
    }

    // Get total count of tasks with filters
    static async getTotalCount(filters = {}) {
        let query = 'SELECT COUNT(*) as count FROM tasks t WHERE 1 = 1';
        const params = [];
        
        // Apply same filters as in findAll
        if (filters.status) {
            query += ' AND t.status = ?';
            params.push(filters.status);
        }
        
        if (filters.priority) {
            query += ' AND t.priority = ?';
            params.push(filters.priority);
        }
        
        if (filters.assignedTo) {
            query += ' AND t.assigned_to = ?';
            params.push(filters.assignedTo);
        }
        
        if (filters.createdBy) {
            query += ' AND t.created_by = ?';
            params.push(filters.createdBy);
        }
        
        if (filters.dueDateFrom) {
            query += ' AND t.due_date >= ?';
            params.push(filters.dueDateFrom);
        }
        
        if (filters.dueDateTo) {
            query += ' AND t.due_date <= ?';
            params.push(filters.dueDateTo);
        }
        
        if (filters.search) {
            query += ' AND (t.title LIKE ? OR t.description LIKE ?)';
            const searchTerm = `%${filters.search}%`;
            params.push(searchTerm, searchTerm);
        }
        
        const results = await executeQuery(query, params);
        return results[0].count;
    }

    // Update task
    static async update(id, taskData) {
        const { title, description, priority, status, dueDate, assignedTo } = taskData;
        
        const query = `
            UPDATE tasks 
            SET title = ?, description = ?, priority = ?, status = ?, 
                due_date = ?, assigned_to = ?, updated_at = NOW() 
            WHERE id = ?
        `;
        
        await executeQuery(query, [title, description, priority, status, dueDate, assignedTo, id]);
        return Task.findById(id);
    }

    // Update task status
    static async updateStatus(id, status) {
        const query = 'UPDATE tasks SET status = ?, updated_at = NOW() WHERE id = ?';
        await executeQuery(query, [status, id]);
        return Task.findById(id);
    }

    // Delete task
    static async delete(id) {
        const query = 'DELETE FROM tasks WHERE id = ?';
        await executeQuery(query, [id]);
    }

    // Get tasks by user (assigned or created)
    static async findByUser(userId, page = 1, limit = config.pagination.tasksPerPage) {
        const offset = (page - 1) * limit;
        
        const query = `
            SELECT t.*, 
                   au.username as assigned_user, au.email as assigned_email,
                   cu.username as created_by_user, cu.email as created_by_email
            FROM tasks t
            LEFT JOIN users au ON t.assigned_to = au.id
            LEFT JOIN users cu ON t.created_by = cu.id
            WHERE t.assigned_to = ? OR t.created_by = ?
            ORDER BY t.created_at DESC
            LIMIT ? OFFSET ?
        `;
        
        const results = await executeQuery(query, [userId, userId, limit, offset]);
        return results.map(task => new Task(task));
    }

    // Get overdue tasks
    static async getOverdueTasks() {
        const query = `
            SELECT t.*, 
                   au.username as assigned_user, au.email as assigned_email,
                   cu.username as created_by_user, cu.email as created_by_email
            FROM tasks t
            LEFT JOIN users au ON t.assigned_to = au.id
            LEFT JOIN users cu ON t.created_by = cu.id
            WHERE t.due_date < NOW() AND t.status != ?
            ORDER BY t.due_date ASC
        `;
        
        const results = await executeQuery(query, [config.taskStatus.COMPLETED]);
        return results.map(task => new Task(task));
    }

    // Get task statistics
    static async getStatistics(userId = null) {
        let query = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as in_progress,
                SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as completed,
                SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as cancelled,
                SUM(CASE WHEN due_date < NOW() AND status != ? THEN 1 ELSE 0 END) as overdue
            FROM tasks
        `;
        
        const params = [
            config.taskStatus.PENDING,
            config.taskStatus.IN_PROGRESS,
            config.taskStatus.COMPLETED,
            config.taskStatus.CANCELLED,
            config.taskStatus.COMPLETED
        ];
        
        if (userId) {
            query += ' WHERE assigned_to = ? OR created_by = ?';
            params.push(userId, userId);
        }
        
        const results = await executeQuery(query, params);
        return results[0];
    }

    // Check if task is overdue
    isOverdue() {
        if (!this.dueDate) return false;
        const now = new Date();
        const dueDate = new Date(this.dueDate);
        return dueDate < now && this.status !== config.taskStatus.COMPLETED;
    }

    // Get priority color for UI
    getPriorityColor() {
        const colors = {
            [config.taskPriority.LOW]: 'success',
            [config.taskPriority.MEDIUM]: 'warning',
            [config.taskPriority.HIGH]: 'danger',
            [config.taskPriority.URGENT]: 'dark'
        };
        return colors[this.priority] || 'secondary';
    }

    // Get status color for UI
    getStatusColor() {
        const colors = {
            [config.taskStatus.PENDING]: 'secondary',
            [config.taskStatus.IN_PROGRESS]: 'primary',
            [config.taskStatus.COMPLETED]: 'success',
            [config.taskStatus.CANCELLED]: 'danger'
        };
        return colors[this.status] || 'secondary';
    }
}