# Complex Client Rewards System - Backend API

A comprehensive e-commerce rewards system backend built with Node.js and Express, featuring role-based access control, transaction management, and a points-based rewards program.

## 🚀 Tech Stack

### Core Technologies
- **Node.js** - JavaScript runtime environment
- **Express.js** - Web application framework for building RESTful APIs
- **Prisma ORM** - Modern database toolkit with type-safe database access
- **SQLite** - Lightweight, file-based relational database

### Security & Authentication
- **JWT (JSON Web Tokens)** - Stateless authentication using `jsonwebtoken` and `express-jwt`
- **Bcrypt** - Password hashing and verification
- **UUID** - Secure token generation for password resets

### Additional Libraries
- **Multer** - File upload handling (for avatar images)
- **Zod** - Schema validation library
- **CORS** - Cross-origin resource sharing support
- **dotenv** - Environment variable management

### Development Tools
- **ESLint** - Code linting and quality assurance
- **Prettier** - Code formatting
- **Nodemon** - Development server with hot-reload

## 🏗️ CS Principles & Design Patterns

### Architecture Patterns

1. **Layered Architecture (Separation of Concerns)**
   - **Routes Layer** (`src/routes/`) - Defines API endpoints and HTTP methods
   - **Controllers Layer** (`src/controllers/`) - Handles request/response logic and validation
   - **Services Layer** (`src/services/`) - Encapsulates business logic and database operations
   - **Middleware Layer** (`src/middleware/`) - Cross-cutting concerns (authentication, file uploads)

2. **Service Layer Pattern**
   - Service classes (`UserService`, `TransactionService`, `PromotionService`) abstract database operations
   - Promotes code reusability and testability
   - Centralizes data access logic

3. **Middleware Pattern**
   - JWT authentication middleware for protected routes
   - Request validation and error handling
   - Modular, composable request processing

### Software Engineering Principles

4. **RESTful API Design**
   - Resource-based URLs (`/users`, `/transactions`, `/auth`)
   - Proper HTTP methods (GET, POST, PATCH)
   - Standard HTTP status codes (200, 201, 400, 401, 403, 404, 409, 500)

5. **Role-Based Access Control (RBAC)**
   - Four-tier role system: `regular`, `cashier`, `manager`, `superuser`
   - Granular permission checks at the controller level
   - Role-based data visibility (e.g., cashiers see limited user info)

6. **Input Validation & Sanitization**
   - Comprehensive validation helpers (`payload-validation.js`)
   - Type checking, format validation (email, password, dates, dollar amounts)
   - Rejection of unexpected fields to prevent injection attacks

7. **Error Handling**
   - Consistent error response format
   - Appropriate HTTP status codes
   - Detailed error messages for debugging
   - Graceful error propagation

8. **Database Design**
   - **Prisma Migrations** - Version-controlled schema evolution
   - **Relational Modeling** - Proper foreign keys and relationships
   - **Enums** - Type-safe constants (RoleType, TransactionType, PromotionType)
   - **Cascade Deletes** - Data integrity maintenance

9. **Concurrency & Performance**
   - `Promise.all()` for parallel database queries (e.g., count + fetch operations)
   - Efficient pagination implementation
   - Database query optimization through Prisma

10. **Security Best Practices**
    - Password hashing with bcrypt (salt rounds: 10)
    - JWT token expiration (24 hours)
    - Secure password reset tokens with expiration
    - Input validation to prevent SQL injection (Prisma handles parameterization)
    - Suspicious user flagging system

## 📋 Project Summary

The CSSU Rewards System is a backend API for managing a points-based loyalty program. It provides:

### Core Features

1. **User Management**
   - User registration with role assignment
   - JWT-based authentication
   - Profile management (name, email, birthday, avatar)
   - Password reset functionality
   - User verification and activation workflow

2. **Transaction System**
   - Purchase transactions with automatic points calculation
   - Transaction adjustments (manager/superuser only)
   - Points tracking and history
   - Suspicious transaction flagging

3. **Promotions System**
   - Automatic promotions (time-based, spending-based)
   - One-time use promotions
   - Promotion validation and application
   - Minimum spending requirements

4. **Points & Rewards**
   - Base points calculation (4 points per dollar spent)
   - Promotional multipliers
   - Points adjustment capabilities

5. **Event Management** (Schema ready, routes commented out)
   - Event creation and management
   - Organizer and guest relationships
   - Points allocation for events

### Database Schema

- **User** - Stores user accounts with roles, points, and profile information
- **Transaction** - Records all financial transactions (purchases, adjustments)
- **Promotion** - Manages promotional campaigns
- **Event** - Event management (ready for implementation)
- **ResetToken** - Secure password reset token storage

## 🛠️ Setup & Installation

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd project_ecommerce_system_backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env` file in the root directory:
   ```env
   JWT_SECRET=your-secret-key-here
   ```

4. **Initialize the database**
   ```bash
   npx prisma migrate dev
   ```

5. **Create a superuser** (optional)
   ```bash
   npm run createsuperuser
   ```

6. **Seed the database** (optional)
   ```bash
   node prisma/seed.js
   ```

### Running the Server

**Development mode** (with auto-reload):
```bash
npm start
```

The server will start on port 8000 by default (configurable via command line argument).

**Production mode**:
```bash
node src/index.js <port>
```

## 📚 API Usage

### Authentication

**Login** (Issue JWT):
```http
POST /auth/tokens
Content-Type: application/json

{
  "utorid": "user123",
  "password": "SecurePass123!"
}
```

**Request Password Reset**:
```http
POST /auth/resets
Content-Type: application/json

{
  "utorid": "user123"
}
```

### User Management

**Get Current User** (requires authentication):
```http
GET /users/me
Authorization: Bearer <jwt-token>
```

**Register New User** (requires manager/superuser):
```http
POST /users
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "utorid": "newuser",
  "name": "New User",
  "email": "newuser@mail.utoronto.ca"
}
```

**Update User Profile**:
```http
PATCH /users/me
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "name": "Updated Name",
  "email": "newemail@mail.utoronto.ca",
  "birthday": "1990-01-01"
}
```

### Transactions

**Create Purchase Transaction** (requires cashier/manager/superuser):
```http
POST /transactions
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "utorid": "customer123",
  "type": "purchase",
  "spent": 25.50,
  "promotionIds": [1, 2],
  "remark": "Optional remark"
}
```

## 🔐 Role Permissions

| Role | Permissions |
|------|-------------|
| **regular** | View own profile, update own profile, change own password |
| **cashier** | All regular permissions + Create purchase transactions, View customer info (limited) |
| **manager** | All cashier permissions + Register users, View full user lists, Update user info, Create adjustment transactions |
| **superuser** | Full system access, including role assignment |

## 📁 Project Structure

```
project_ecommerce_system_backend/
├── prisma/
│   ├── schema.prisma          # Database schema definition
│   ├── migrations/            # Database migration history
│   ├── seed.js                # Database seeding script
│   └── createsu.js            # Superuser creation script
├── src/
│   ├── config.js              # Configuration (Prisma client, JWT secret)
│   ├── index.js               # Application entry point
│   ├── controllers/           # Request handlers
│   │   ├── users.js
│   │   ├── transactions.js
│   │   ├── issue-jwt.js
│   │   └── reset-password.js
│   ├── services/              # Business logic layer
│   │   ├── users.js
│   │   ├── transactions.js
│   │   ├── promotions.js
│   │   └── reset-token.js
│   ├── routes/                # API route definitions
│   │   ├── auth.js
│   │   ├── users.js
│   │   └── transactions.js
│   ├── middleware/            # Express middleware
│   │   ├── authentication.js
│   │   └── multer.js
│   └── helpers/               # Utility functions
│       ├── payload-validation.js
│       └── points.js
├── uploads/                    # File upload storage
├── package.json
├── eslint.config.cjs
└── README.md
```

## 🧪 Development Scripts

```bash
npm start              # Start development server (nodemon)
npm run lint          # Run ESLint
npm run lint:fix      # Fix ESLint errors automatically
npm run format        # Format code with Prettier
npm run createsuperuser  # Create a superuser account
npm run clean         # Clean database and dependencies (use with caution)
```

## 🔍 Key Implementation Details

- **Concurrent Database Queries**: Uses `Promise.all()` for parallel operations (e.g., fetching count and results simultaneously)
- **Password Security**: Bcrypt hashing with 10 salt rounds
- **Token Management**: UUID v4 for reset tokens, JWT for session management
- **Validation**: Custom validation helpers ensure data integrity before database operations
- **Error Responses**: Consistent JSON error format with appropriate HTTP status codes
- **Pagination**: Efficient pagination with skip/take pattern for large datasets

## 📝 Notes

- The events and promotions routes are currently commented out in `src/index.js` but the schema and services are ready for implementation
- File upload functionality (Multer) is prepared but currently commented out in user routes
- Database uses SQLite for development; easily switchable to PostgreSQL/MySQL via Prisma configuration

## 👥 Author

CSC309 Student, Winter 2025

## 📄 License

ISC
