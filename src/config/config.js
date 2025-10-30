import dotenv from 'dotenv';

dotenv.config();

export const config = {
    // Server Configuration
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
    
    // Application Configuration
    appName: process.env.APP_NAME || 'Task Management System',
    appUrl: process.env.APP_URL || 'http://localhost:3000',
    
    // Database Configuration
    database: {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        name: process.env.DB_NAME || 'task_management'
    },
    
    // Session Configuration
    session: {
        secret: process.env.SESSION_SECRET || 'your-super-secret-session-key',
        name: process.env.SESSION_NAME || 'task-manager-session',
        cookie: {
            maxAge: 24 * 60 * 60 * 1000, // 24 hours
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production'
        }
    },
    
    // Security Configuration
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS) || 12,
    
    // Pagination Configuration
    pagination: {
        tasksPerPage: parseInt(process.env.TASKS_PER_PAGE) || 10,
        usersPerPage: parseInt(process.env.USERS_PER_PAGE) || 10
    },
    
    // Task Configuration
    taskStatus: {
        PENDING: 'pending',
        IN_PROGRESS: 'in_progress',
        COMPLETED: 'completed',
        CANCELLED: 'cancelled'
    },
    
    taskPriority: {
        LOW: 'low',
        MEDIUM: 'medium',
        HIGH: 'high',
        URGENT: 'urgent'
    },
    
    userRoles: {
        ADMIN: 'admin',
        MANAGER: 'manager',
        MEMBER: 'member'
    }
};

export default config;