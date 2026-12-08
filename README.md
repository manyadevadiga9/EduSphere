@'
# 🎓 EduSphere

### Your Complete Academic Ecosystem

EduSphere is a full-stack academic management platform designed to simplify student administration, classroom management, academic assessments and student performance tracking through integrated Management and Student Portals.

Developed as an academic project at Atria Institute of Technology.

---

## 🚀 Project Overview

EduSphere bridges the gap between faculty and students by providing a centralized academic workspace.

Faculty can manage student records, create classrooms, enter assessment marks and generate academic reports, while students can securely access their academic information and performance.

Both portals share a centralized MongoDB database.

## ✨ Key Features

### Management Portal

- Academic dashboard
- Student directory with search and pagination
- Manual student registration
- Bulk student import using Excel
- Classroom creation and management
- Automatic student allocation
- Individual and classroom-based marks entry
- Academic performance analytics
- Excel and PDF reports
- Student account approval
- Profile and password management

### Student Portal

- Personalized academic dashboard
- Enrolled subjects and faculty information
- Academic assessment marks
- Subject-wise performance analytics
- Enrollment details
- Personal profile
- Account settings and password management

## 📊 Assessment Structure

| Assessment | Maximum Marks |
|------------|---------------|
| Internal Assessment 1 | 40 |
| Internal Assessment 2 | 40 |
| Assignment | 20 |
| Total | 100 |

Marks entered by faculty are stored centrally and displayed in the Student Portal when academic data is refreshed.

## 🛠️ Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JWT |
| Password Hashing | BCrypt |
| Email Services | Nodemailer |
| Excel Processing | ExcelJS |
| API Validation | Express Validator |
| Security Middleware | Helmet, Express Rate Limit |

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Management Portal] --> C[Express REST API]
    B[Student Portal] --> C
    C --> D[Authentication and Authorization]
    D --> E[Application Routes]
    E --> F[Mongoose Models]
    F --> G[(MongoDB Atlas)]
    E --> H[Email Services]
    E --> I[Academic Analytics]
```

## 📁 Project Structure

```text
EduSphere/
├── config/
├── middleware/
├── models/
├── routes/
├── utils/
├── public/
│   ├── assets/
│   ├── css/
│   ├── js/
│   ├── management/
│   ├── student/
│   └── vendor/
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

## 🔐 Security Features

- JWT-based authentication
- Role-based API access
- Password hashing using BCrypt
- Email OTP for demo management registration
- Student academic account approval
- Password recovery
- Password change verification
- Session invalidation after password changes
- API rate limiting
- Input validation
- Security headers

## ⚙️ Installation and Setup

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account
- SMTP-compatible email account

### 1. Clone the repository

```bash
git clone https://github.com/manyadevadiga9/EduSphere.git
cd EduSphere
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment variables

Create a .env file using .env.example as a reference.

Configure your own MongoDB connection string, JWT secrets and email credentials.

Never commit actual environment credentials.

### 4. Start the application

```bash
npm start
```

### 5. Open the application

```text
http://127.0.0.1:3001/
```

## 💻 Development Mode

```bash
npm run dev
```

## 📱 Responsive Design

EduSphere provides a responsive interface for desktop, laptop, tablet and mobile screens, including collapsible mobile navigation.

## 🔄 Academic Workflow

1. Management creates student records.
2. Faculty creates subject classrooms.
3. Students are allocated based on department, semester and section.
4. Faculty enters internal assessment and assignment marks.
5. Student registers and receives academic account approval.
6. Student accesses personal academic records.
7. Academic analytics reflect the latest saved marks.

## ⚠️ Project Scope and Limitations

EduSphere is an educational prototype intended for isolated demonstration using fictional student records.

The application runs locally in demo mode.

Production deployment requires stronger institutional identity verification, faculty authorization, historical academic record management, dependency security review and comprehensive security testing.

## 🔮 Future Enhancements

- Attendance management
- Academic timetable integration
- Student notifications
- Historical semester records
- Institutional identity verification
- Advanced academic analytics

## 🏫 Institution

Atria Institute of Technology
Bengaluru, Karnataka, India

---

### EduSphere — Your Complete Academic Ecosystem
'@ | Set-Content -Encoding UTF8 README.md