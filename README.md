# Task Management System

A comprehensive task management web application built with Node.js, MySQL, and EJS template engine using ES modules.

## Features

- **User Authentication**: Secure registration, login, and session management
- **Role-Based Access Control**: Admin, Manager, and Member roles with appropriate permissions
- **Task Management**: Create, assign, update, and delete tasks with priority and due dates
- **Task Filtering & Sorting**: Filter and sort tasks by status, priority, assignee, and due date
- **Responsive Design**: Modern, responsive UI built with EJS templates

## Tech Stack

- **Backend**: Node.js with Express.js (ES Modules)
- **Database**: MySQL
- **Template Engine**: EJS
- **Authentication**: bcrypt for password hashing, express-session for session management
- **Validation**: express-validator
- **Security**: helmet, CORS protection

## Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd Task-Manager
```

2. Install dependencies:

```bash
npm install
```

3. Configure environment variables:

   - Copy `.env.example` to `.env`
   - Update database credentials and other configuration

4. Initialize the database:

```bash
npm run db:init
```

5. Start the application:

```bash
# Development mode
npm run dev

# Production mode
npm start
```

## Project Structure

```
Task-Manager/
├── src/
│   ├── config/         # Database and app configuration
│   ├── controllers/    # Route handlers
│   ├── middleware/     # Custom middleware
│   ├── models/         # Database models
│   ├── routes/         # Route definitions
│   └── views/          # EJS templates
├── public/             # Static assets (CSS, JS, images)
├── database/           # Database initialization scripts
└── server.js           # Application entry point
```

## User Roles

- **Admin**: Full system access, user management
- **Manager**: Team management, task assignment, reporting
- **Member**: Personal task management, view assigned tasks

## API Endpoints

### Authentication

- `GET /auth/login` - Login page
- `POST /auth/login` - Login user
- `GET /auth/register` - Registration page
- `POST /auth/register` - Register user
- `POST /auth/logout` - Logout user

### Tasks

- `GET /tasks` - List tasks with filtering/sorting
- `GET /tasks/create` - Create task form
- `POST /tasks` - Create new task
- `GET /tasks/:id` - View task details
- `PUT /tasks/:id` - Update task
- `DELETE /tasks/:id` - Delete task

### Users (Admin/Manager only)

- `GET /users` - List users
- `GET /users/:id` - View user profile
- `PUT /users/:id/role` - Update user role

## Database Schema

### Users Table

- id, username, email, password, role, created_at, updated_at

### Tasks Table

- id, title, description, priority, status, due_date, assigned_to, created_by, created_at, updated_at

### Roles

- admin, manager, member

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License.
