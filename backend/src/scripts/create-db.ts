const { Client } = require('pg');

async function createDb() {
    const client = new Client({
        user: 'postgres',
        password: 'password',
        host: 'localhost',
        port: 5432,
        database: 'postgres', // Connect to default DB
    });

    try {
        await client.connect();
        console.log("Connected to 'postgres' database.");

        // Check if DB exists
        const res = await client.query("SELECT 1 FROM pg_database WHERE datname = 'studyai'");
        if (res.rowCount === 0) {
            console.log("Creating database 'studyai'...");
            await client.query("CREATE DATABASE studyai");
            console.log("✅ Database 'studyai' created.");
        } else {
            console.log("ℹ️ Database 'studyai' already exists.");
        }
    } catch (err) {
        console.error("Error creating database:", err);
    } finally {
        await client.end();
    }
}

createDb();
