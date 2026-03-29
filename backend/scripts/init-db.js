require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function initDB() {
    try {
        console.log("Connecting to MySQL natively...");
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || 'nirwani',
            multipleStatements: true
        });
        
        const schemaPath = path.join(__dirname, '../schema.sql');
        const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
        const queries = schemaSQL.split(';').filter(q => q.trim().length > 0);
        
        for (const query of queries) {
            await connection.query(query);
        }
        
        console.log("Database initialized successfully via Node!");
        process.exit(0);
    } catch (err) {
        console.error("Error initializing DB:", err);
        process.exit(1);
    }
}
initDB();
