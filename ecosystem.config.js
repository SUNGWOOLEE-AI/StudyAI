module.exports = {
    apps: [
        {
            name: 'studyai-db',
            cwd: './backend',
            script: './node_modules/ts-node/dist/bin.js',
            args: 'src/scripts/start-db.ts',
            autorestart: true,
            watch: false,
            env: {
                NODE_ENV: 'development'
            }
        },
        {
            name: 'studyai-backend',
            cwd: './backend',
            script: './node_modules/ts-node/dist/bin.js',
            args: 'src/app.ts',
            autorestart: true,
            watch: false,
            delay: 5000,
            env: {
                NODE_ENV: 'development'
            }
        },
        {
            name: 'studyai-frontend',
            cwd: './frontend',
            script: './node_modules/vite/bin/vite.js',
            args: '--host 0.0.0.0',
            autorestart: true,
            watch: false,
            env: {
                NODE_ENV: 'development'
            }
        },
        {
            name: 'studyai-tunnel',
            cwd: './backend',
            script: './cloudflared.exe',
            args: 'tunnel --config ./config.yml run',
            autorestart: true,
            watch: false,
            delay: 10000,
            env: {
                NODE_ENV: 'development'
            }
        }
    ]
};
