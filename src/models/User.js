import { executeQuery } from '../config/database.js';
import bcrypt from 'bcrypt';
import config from '../config/config.js';

export class User {
    constructor(userData) {
        this.id = userData.id;
        this.username = userData.username;
        this.email = userData.email;
        this.password = userData.password;
        this.role = userData.role || config.userRoles.MEMBER;
        this.createdAt = userData.created_at;
        this.updatedAt = userData.updated_at;
    }

    // Create a new user
    static async create(userData) {
        const { username, email, password, role = config.userRoles.MEMBER } = userData;
        
        // Hash password
        const hashedPassword = await bcrypt.hash(password, config.bcryptRounds);
        
        const query = `
            INSERT INTO users (username, email, password, role, created_at) 
            VALUES (?, ?, ?, ?, NOW())
        `;
        
        const result = await executeQuery(query, [username, email, hashedPassword, role]);
        return result.insertId;
    }

    // Find user by ID
    static async findById(id) {
        const query = 'SELECT * FROM users WHERE id = ?';
        const results = await executeQuery(query, [id]);
        return results.length > 0 ? new User(results[0]) : null;
    }

    // Find user by email
    static async findByEmail(email) {
        const query = 'SELECT * FROM users WHERE email = ?';
        const results = await executeQuery(query, [email]);
        return results.length > 0 ? new User(results[0]) : null;
    }

    // Find user by username
    static async findByUsername(username) {
        const query = 'SELECT * FROM users WHERE username = ?';
        const results = await executeQuery(query, [username]);
        return results.length > 0 ? new User(results[0]) : null;
    }

    // Get all users with pagination
    static async findAll(page = 1, limit = config.pagination.usersPerPage, role = null) {
        const offset = (page - 1) * limit;
        let query = `
            SELECT id, username, email, role, created_at, updated_at 
            FROM users
        `;
        let params = [];
        
        if (role) {
            query += ' WHERE role = ?';
            params.push(role);
        }
        
        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);
        
        const results = await executeQuery(query, params);
        return results.map(user => new User(user));
    }

    // Get total count of users
    static async getTotalCount(role = null) {
        let query = 'SELECT COUNT(*) as count FROM users';
        let params = [];
        
        if (role) {
            query += ' WHERE role = ?';
            params.push(role);
        }
        
        const results = await executeQuery(query, params);
        return results[0].count;
    }

    // Update user
    static async update(id, userData) {
        const { username, email, role } = userData;
        
        const query = `
            UPDATE users 
            SET username = ?, email = ?, role = ?, updated_at = NOW() 
            WHERE id = ?
        `;
        
        await executeQuery(query, [username, email, role, id]);
        return User.findById(id);
    }

    // Update password
    static async updatePassword(id, newPassword) {
        const hashedPassword = await bcrypt.hash(newPassword, config.bcryptRounds);
        
        const query = 'UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?';
        await executeQuery(query, [hashedPassword, id]);
    }

    // Delete user
    static async delete(id) {
        const query = 'DELETE FROM users WHERE id = ?';
        await executeQuery(query, [id]);
    }

    // Verify password
    async verifyPassword(password) {
        return await bcrypt.compare(password, this.password);
    }

    // Check if user has permission
    hasPermission(requiredRole) {
        const roleHierarchy = {
            [config.userRoles.MEMBER]: 1,
            [config.userRoles.MANAGER]: 2,
            [config.userRoles.ADMIN]: 3
        };
        
        return roleHierarchy[this.role] >= roleHierarchy[requiredRole];
    }

    // Get user's tasks count
    async getTasksCount() {
        const query = 'SELECT COUNT(*) as count FROM tasks WHERE assigned_to = ?';
        const results = await executeQuery(query, [this.id]);
        return results[0].count;
    }

    // Serialize user data (remove sensitive information)
    toJSON() {
        const { password, ...userWithoutPassword } = this;
        return userWithoutPassword;
    }
}