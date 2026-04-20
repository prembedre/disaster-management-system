# Disaster Management System 🚨

## Overview
A comprehensive, full-stack web application designed for efficient disaster relief coordination. This platform facilitates real-time communication, volunteer management, resource allocation, victim tracking, and overall situational awareness during emergency situations.

## Core Features
- **Real-Time Data & Alerts:** Powered by `Socket.io` to instantly notify connected clients and coordinate efforts without page reloads.
- **Resource Management:** Easily track, request, and allocate life-saving resources (food, medical supplies, rescue teams).
- **Analytical Dashboards:** Beautiful, interactive dashboards using `Recharts` for real-time visualization of data.
- **Secure Authentication:** Role-based access control leveraging JWT (JSON Web Tokens) and Bcrypt for data security.
- **Responsive UI:** Modern, accessible, and highly responsive user interface built dynamically with React and TailwindCSS.

## Tech Stack

### 💻 Frontend
- **Library:** React 18
- **Language:** TypeScript
- **Build Tool:** Vite
- **Styling:** TailwindCSS
- **State Management:** Redux Toolkit & Redux Persist
- **Routing:** React Router DOM (v6)
- **Data Visualization:** Recharts
- **Icons:** Lucide-React
- **Real-time Client:** Socket.io-client

### ⚙️ Backend
- **Environment:** Node.js
- **Framework:** Express.js
- **Database:** MySQL (using the `mysql2` driver)
- **Authentication:** JWT (`jsonwebtoken`) & `bcryptjs`
- **Real-time Server:** Socket.io

## Installation & Setup

### Prerequisites
- [Node.js](https://nodejs.org/en/) (v16+)
- [MySQL Server](https://dev.mysql.com/downloads/)

### 1. Database Configuration
Ensure MySQL is running on your machine.
1. Connect to your MySQL instance.
2. In the root directory of the project, execute the provided SQL scripts to construct the database exactly as required. You can load them individually in order (e.g., `01_schema.sql`, `02_seed_data.sql`, `03_triggers.sql`, etc.) or use the primary script if configured to run all:
   ```sql
   source 00_run_all.sql
   ```

### 2. Backend Setup
1. Open a terminal and navigate into the backend directory:
   ```bash
   cd server
   ```
2. Install the necessary dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `server` directory and configure the following required environment variables (adjust values based on your setup):
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=your_database_name
   JWT_SECRET=your_super_secret_key
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

### 3. Frontend Setup
1. Open a new terminal window and navigate to the root directory of the project.
2. Install the necessary dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to the localhost URL provided by Vite (usually `http://localhost:5173`).

## Project Structure
```text
disaster-management-system/
├── server/                 # Node.js + Express backend
│   ├── config/             # DB configurations
│   ├── controllers/        # Route logic and handlers
│   ├── middleware/         # Custom Express middlewares (Auth, etc.)
│   ├── routes/             # API routing
│   └── package.json    
├── src/                    # React frontend source code
│   ├── api/                # Axios instances and API services
│   ├── hooks/              # Custom React hooks 
│   ├── pages/              # Primary application pages/views
│   ├── redux/              # Redux slices and store configuration
│   ├── types/              # TypeScript typings
│   └── ...                 
├── *.sql                   # MySQL initializations, schemas, and seeding
├── package.json            # Frontend dependency manifest
└── vite.config.ts          # Vite build configuration
```

## Contributing
Contributions are always welcome! Feel free to fork the repository, make your changes, and submit a pull request. Make sure your code is well-linted and follows the existing structure.

## License
[MIT License](LICENSE)
