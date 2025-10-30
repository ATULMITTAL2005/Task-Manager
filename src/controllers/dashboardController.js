import { User, Task } from '../models/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import config from '../config/config.js';

export class DashboardController {
    // Show dashboard
    static index = asyncHandler(async (req, res) => {
        const user = req.user;
        
        try {
            // Get task statistics
            const userId = user.role === config.userRoles.MEMBER ? user.id : null;
            const taskStats = await Task.getStatistics(userId);
            
            // Get recent tasks
            const recentTasksFilters = user.role === config.userRoles.MEMBER 
                ? { assignedTo: user.id } 
                : {};
            const recentTasks = await Task.findAll(recentTasksFilters, 1, 5);
            
            // Get overdue tasks
            const overdueTasks = await Task.getOverdueTasks();
            const filteredOverdueTasks = user.role === config.userRoles.MEMBER 
                ? overdueTasks.filter(task => task.assignedTo === user.id || task.createdBy === user.id)
                : overdueTasks;
            
            // Additional statistics for admins and managers
            let userStats = null;
            if (user.role !== config.userRoles.MEMBER) {
                const totalUsers = await User.getTotalCount();
                const adminCount = await User.getTotalCount(config.userRoles.ADMIN);
                const managerCount = await User.getTotalCount(config.userRoles.MANAGER);
                const memberCount = await User.getTotalCount(config.userRoles.MEMBER);
                
                userStats = {
                    total: totalUsers,
                    admins: adminCount,
                    managers: managerCount,
                    members: memberCount
                };
            }

            res.render('dashboard/index', {
                title: 'Dashboard',
                user,
                taskStats,
                userStats,
                recentTasks,
                overdueTasks: filteredOverdueTasks.slice(0, 5), // Show only first 5
                taskStatus: config.taskStatus,
                taskPriority: config.taskPriority
            });
        } catch (error) {
            console.error('Dashboard error:', error);
            res.render('dashboard/index', {
                title: 'Dashboard',
                user,
                taskStats: { total: 0, pending: 0, in_progress: 0, completed: 0, cancelled: 0, overdue: 0 },
                userStats: null,
                recentTasks: [],
                overdueTasks: [],
                taskStatus: config.taskStatus,
                taskPriority: config.taskPriority,
                error: 'Unable to load dashboard statistics'
            });
        }
    });

    // Get dashboard data (AJAX)
    static getData = asyncHandler(async (req, res) => {
        const user = req.user;
        
        try {
            // Get task statistics
            const userId = user.role === config.userRoles.MEMBER ? user.id : null;
            const taskStats = await Task.getStatistics(userId);
            
            // Get recent tasks
            const recentTasksFilters = user.role === config.userRoles.MEMBER 
                ? { assignedTo: user.id } 
                : {};
            const recentTasks = await Task.findAll(recentTasksFilters, 1, 5);
            
            // Get overdue tasks
            const overdueTasks = await Task.getOverdueTasks();
            const filteredOverdueTasks = user.role === config.userRoles.MEMBER 
                ? overdueTasks.filter(task => task.assignedTo === user.id || task.createdBy === user.id)
                : overdueTasks;
            
            // Additional statistics for admins and managers
            let userStats = null;
            if (user.role !== config.userRoles.MEMBER) {
                const totalUsers = await User.getTotalCount();
                const adminCount = await User.getTotalCount(config.userRoles.ADMIN);
                const managerCount = await User.getTotalCount(config.userRoles.MANAGER);
                const memberCount = await User.getTotalCount(config.userRoles.MEMBER);
                
                userStats = {
                    total: totalUsers,
                    admins: adminCount,
                    managers: managerCount,
                    members: memberCount
                };
            }

            res.json({
                taskStats,
                userStats,
                recentTasks,
                overdueTasks: filteredOverdueTasks.slice(0, 5)
            });
        } catch (error) {
            console.error('Dashboard data error:', error);
            res.status(500).json({ error: 'Unable to load dashboard data' });
        }
    });
}