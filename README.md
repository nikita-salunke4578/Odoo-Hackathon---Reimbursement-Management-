***ODOO Hackathon - Reimbursement Management System***

A scalable **Reimbursement Management System** designed to automate expense submission and approval workflows within organizations. This backend-driven system replaces manual processes with a flexible, rule-based engine supporting multi-level approvals, conditional logic, and real-time status tracking.

### 🚀 Key Features

* **Role-Based Access Control (RBAC)** – Admin, Manager, Employee workflows
* **Dynamic Approval Engine** – Supports sequential, percentage-based, and hybrid approval rules
* **Multi-Level Approval Flow** – Configurable approvers with ordered or parallel execution
* **Manager Auto-Inclusion** – Automatically routes requests to reporting managers
* **Expense Management** – Submit, track, and manage expense claims with status lifecycle
* **OCR Integration Ready** – Auto-extract receipt data (amount, date, vendor)
* **Currency Handling** – Multi-currency support with real-time conversion
* **Audit Trail** – Complete tracking of approval actions and decisions

### 🛠️ Tech Stack

* **Backend:** Node.js, Express.js
* **Database:** MySQL 
* **Authentication:** JWT 
* **Other:** REST APIs, Transactional workflows

### 🧠 System Design Highlights

* Rule-driven workflow engine (category + user + conditions)
* Separation of concerns (controllers → services → repositories)
* Transaction-safe approval processing
* Extensible architecture for scaling approval logic

### 📌 Use Case

Ideal for companies looking to streamline reimbursement processes, enforce approval policies, and maintain transparency across teams.
