import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
};

const databaseName = process.env.DB_NAME || 'task_management';

const createDatabaseSQL = `
    CREATE DATABASE IF NOT EXISTS ${databaseName} 
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
`;

const createTablesSQL = `
    USE ${databaseName};

    -- Create users table
    CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'manager', 'member') DEFAULT 'member',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_username (username),
        INDEX idx_role (role)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- Create tasks table
    CREATE TABLE IF NOT EXISTS tasks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
        status ENUM('pending', 'in_progress', 'completed', 'cancelled') DEFAULT 'pending',
        due_date DATETIME NULL,
        assigned_to INT NULL,
        created_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_status (status),
        INDEX idx_priority (priority),
        INDEX idx_assigned_to (assigned_to),
        INDEX idx_created_by (created_by),
        INDEX idx_due_date (due_date),
        INDEX idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- Create sessions table for express-session
    CREATE TABLE IF NOT EXISTS sessions (
        session_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
        expires INT(11) UNSIGNED NOT NULL,
        data MEDIUMTEXT COLLATE utf8mb4_bin,
        PRIMARY KEY (session_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const seedDataSQL = async () => {
    const bcryptRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
    
    // Hash passwords
    const adminPassword = await bcrypt.hash('admin123', bcryptRounds);
    const managerPassword = await bcrypt.hash('manager123', bcryptRounds);
    const memberPassword = await bcrypt.hash('member123', bcryptRounds);
    
    return `
        USE ${databaseName};

        -- Insert demo users
        INSERT IGNORE INTO users (username, email, password, role) VALUES
        ('admin', 'admin@demo.com', '${adminPassword}', 'admin'),
        ('manager', 'manager@demo.com', '${managerPassword}', 'manager'),
        ('member', 'member@demo.com', '${memberPassword}', 'member'),
        ('john_doe', 'john@demo.com', '${memberPassword}', 'member'),
        ('jane_smith', 'jane@demo.com', '${memberPassword}', 'member');

        -- Insert demo tasks
        INSERT IGNORE INTO tasks (title, description, priority, status, due_date, assigned_to, created_by) VALUES
        (
            'Setup Development Environment',
            'Install Node.js, MySQL, and configure the development environment for the task management system.',
            'high',
            'completed',
            DATE_ADD(NOW(), INTERVAL -2 DAY),
            (SELECT id FROM users WHERE username = 'john_doe'),
            (SELECT id FROM users WHERE username = 'admin')
        ),
        (
            'Design Database Schema',
            'Create the database schema for users, tasks, and related tables with proper relationships.',
            'high',
            'completed',
            DATE_ADD(NOW(), INTERVAL -1 DAY),
            (SELECT id FROM users WHERE username = 'manager'),
            (SELECT id FROM users WHERE username = 'admin')
        ),
        (
            'Implement User Authentication',
            'Build user registration, login, and session management functionality with proper security measures.',
            'high',
            'in_progress',
            DATE_ADD(NOW(), INTERVAL 1 DAY),
            (SELECT id FROM users WHERE username = 'john_doe'),
            (SELECT id FROM users WHERE username = 'manager')
        ),
        (
            'Create Task Management UI',
            'Design and implement the user interface for creating, editing, and managing tasks.',
            'medium',
            'pending',
            DATE_ADD(NOW(), INTERVAL 3 DAY),
            (SELECT id FROM users WHERE username = 'jane_smith'),
            (SELECT id FROM users WHERE username = 'manager')
        ),
        (
            'Implement Role-Based Access Control',
            'Add RBAC functionality to control access based on user roles (admin, manager, member).',
            'high',
            'pending',
            DATE_ADD(NOW(), INTERVAL 2 DAY),
            (SELECT id FROM users WHERE username = 'john_doe'),
            (SELECT id FROM users WHERE username = 'admin')
        ),
        (
            'Add Task Filtering and Sorting',
            'Implement filtering and sorting capabilities for the task list view.',
            'medium',
            'pending',
            DATE_ADD(NOW(), INTERVAL 5 DAY),
            (SELECT id FROM users WHERE username = 'jane_smith'),
            (SELECT id FROM users WHERE username = 'manager')
        ),
        (
            'Write Unit Tests',
            'Create comprehensive unit tests for all major components and functions.',
            'medium',
            'pending',
            DATE_ADD(NOW(), INTERVAL 7 DAY),
            (SELECT id FROM users WHERE username = 'member'),
            (SELECT id FROM users WHERE username = 'manager')
        ),
        (
            'Setup Production Deployment',
            'Configure production environment and deployment pipeline.',
            'low',
            'pending',
            DATE_ADD(NOW(), INTERVAL 10 DAY),
            (SELECT id FROM users WHERE username = 'admin'),
            (SELECT id FROM users WHERE username = 'admin')
        ),
        (
            'User Training Documentation',
            'Create user guides and training materials for the task management system.',
            'low',
            'pending',
            DATE_ADD(NOW(), INTERVAL 14 DAY),
            (SELECT id FROM users WHERE username = 'jane_smith'),
            (SELECT id FROM users WHERE username = 'manager')
        ),
        (
            'Performance Optimization',
            'Optimize database queries and application performance for better user experience.',
            'medium',
            'pending',
            DATE_ADD(NOW(), INTERVAL 21 DAY),
            NULL,
            (SELECT id FROM users WHERE username = 'admin')
        ),
        (
            'Security Audit (OVERDUE)',
            'Conduct a comprehensive security audit of the application.',
            'urgent',
            'pending',
            DATE_ADD(NOW(), INTERVAL -3 DAY),
            (SELECT id FROM users WHERE username = 'admin'),
            (SELECT id FROM users WHERE username = 'admin')
        ),
        (
            'Bug Fixes (OVERDUE)',
            'Fix reported bugs in the user interface and backend functionality.',
            'high',
            'in_progress',
            DATE_ADD(NOW(), INTERVAL -1 DAY),
            (SELECT id FROM users WHERE username = 'john_doe'),
            (SELECT id FROM users WHERE username = 'manager')
        );
    `;
};

async function initializeDatabase() {
    let connection;
    
    try {
        console.log('🔄 Connecting to MySQL server...');
        
        // Connect to MySQL server (without database)
        connection = await mysql.createConnection(dbConfig);
        
        console.log('✅ Connected to MySQL server');
        console.log('🔄 Creating database...');
        
        // Create database
        await connection.execute(createDatabaseSQL);
        console.log(`✅ Database '${databaseName}' created or already exists`);
        
        console.log('🔄 Creating tables...');
        
        // Create tables
        await connection.execute(createTablesSQL);
        console.log('✅ Tables created successfully');
        
        console.log('🔄 Seeding demo data...');
        
        // Seed demo data
        const seedSQL = await seedDataSQL();
        await connection.execute(seedSQL);
        console.log('✅ Demo data seeded successfully');
        
        console.log('🎉 Database initialization completed!');
        console.log('\n' + '='.repeat(50));
        console.log('DEMO ACCOUNTS:');
        console.log('Admin:   admin@demo.com   / admin123');
        console.log('Manager: manager@demo.com / manager123');
        console.log('Member:  member@demo.com  / member123');
        console.log('='.repeat(50));
        
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
    initializeDatabase();
}

export default initializeDatabase;