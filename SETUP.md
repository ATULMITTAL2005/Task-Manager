# Task Management System - Setup Guide

## Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment**
   - Copy `.env` file and update database credentials
   - Ensure MySQL server is running

3. **Initialize Database**
   ```bash
   npm run db:init
   ```

4. **Start Application**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

5. **Access Application**
   - Open browser to: http://localhost:3000
   - Use demo accounts to test features

## Demo Accounts

| Role    | Email              | Password   | Permissions                           |
|---------|-------------------|------------|---------------------------------------|
| Admin   | admin@demo.com    | admin123   | Full system access, user management   |
| Manager | manager@demo.com  | manager123 | Team management, task assignment      |
| Member  | member@demo.com   | member123  | Personal task management              |

## Features Overview

### ✅ User Authentication
- Secure registration and login
- Password hashing with bcrypt
- Session-based authentication
- Profile management

### ✅ Role-Based Access Control
- **Admin**: Full system access, user management
- **Manager**: Team management, task assignment, reporting  
- **Member**: Personal task management, view assigned tasks

### ✅ Task Management
- Create, edit, update, delete tasks
- Task assignment with user roles
- Priority levels: Low, Medium, High, Urgent
- Status tracking: Pending, In Progress, Completed, Cancelled
- Due date management with overdue detection

### ✅ Advanced Features
- Task filtering and sorting
- Search functionality
- Dashboard with statistics
- Responsive design
- Real-time status updates
- Data validation and error handling

### ✅ Security Features
- Input validation and sanitization
- CSRF protection
- SQL injection prevention
- XSS protection with helmet
- Rate limiting
- Session security

## Technical Implementation

### Architecture
- **Backend**: Node.js with Express.js (ES Modules)
- **Database**: MySQL with connection pooling
- **Frontend**: EJS templates with Bootstrap 5
- **Authentication**: bcrypt + express-session
- **Validation**: express-validator

### Project Structure
```
Task-Manager/
├── src/
│   ├── config/         # Database and app configuration
│   ├── controllers/    # Business logic handlers
│   ├── middleware/     # Custom middleware (auth, validation)
│   ├── models/         # Database models and queries
│   ├── routes/         # Route definitions
│   └── views/          # EJS templates
├── public/             # Static assets (CSS, JS)
├── database/           # Database initialization
└── server.js           # Application entry point
```

### Key Features Implementation

1. **Modular Design**: Separation of concerns with dedicated folders
2. **ES Modules**: Modern JavaScript module system
3. **Database Models**: Structured data access layer
4. **Middleware Stack**: Authentication, validation, error handling
5. **Template Engine**: Server-side rendering with EJS
6. **Responsive UI**: Bootstrap-based responsive design

## Deployment Notes

1. **Environment Variables**: Update `.env` for production
2. **Database**: Configure production MySQL instance
3. **Session Store**: Uses MySQL session store for scalability
4. **Security**: Enable HTTPS in production
5. **Process Management**: Use PM2 or similar for production

## Troubleshooting

### Common Issues
1. **Database Connection**: Verify MySQL credentials in `.env`
2. **Port Conflicts**: Change PORT in `.env` if 3000 is occupied
3. **Session Issues**: Clear browser cookies and restart server
4. **Permission Errors**: Check file permissions for uploads

### Support
- Check console logs for detailed error messages
- Verify database connection with `npm run db:init`
- Ensure all dependencies are installed with `npm install`

---

**Built with ❤️ using Node.js, MySQL, and EJS**