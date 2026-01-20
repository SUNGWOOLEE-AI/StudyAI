import dotenv from "dotenv";
dotenv.config();

const EmbeddedPostgres = require('embedded-postgres').default;

async function startDb() {
    try {
        console.log("Starting Embedded PostgreSQL...");
        const pg = new EmbeddedPostgres({
            databaseDir: 'postgres_data',
            port: parseInt(process.env.DB_PORT || '5432'),
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'password',
            dbName: process.env.DB_NAME || 'studyai',
        });
        if (!require('fs').existsSync('postgres_data')) {
            await pg.initialise();
            console.log("pg.initialise() done");
        } else {
            console.log("Data directory exists, skipping initialise");
        }
        await pg.start();
        console.log("pg.start() done");

        console.log("✅ Embedded PostgreSQL started on port 5432");
        console.log("   User: postgres");
        console.log("   Pass: password");
        console.log("   DB:   studyai");
        console.log("Press Ctrl+C to stop.");

        // Keep process alive to keep DB running
        process.on('SIGINT', async () => {
            console.log("Stopping database...");
            await pg.stop();
            process.exit(0);
        });

        // Keep alive hack
        setInterval(() => { }, 1000 * 60 * 60);
    } catch (error) {
        console.error("Failed to start embedded Postgres:", error);
    }
}

startDb();
