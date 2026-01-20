import http from 'http';
import { execSync } from 'child_process';
import net from 'net';

async function checkPort(port: number, host: string = '127.0.0.1'): Promise<boolean> {
    return new Promise((resolve) => {
        const socket = new net.Socket();
        socket.setTimeout(2000);
        socket.on('connect', () => {
            socket.destroy();
            resolve(true);
        });
        socket.on('timeout', () => {
            socket.destroy();
            resolve(false);
        });
        socket.on('error', () => {
            socket.destroy();
            resolve(false);
        });
        socket.connect(port, host);
    });
}

async function checkHttp(url: string): Promise<{ ok: boolean, error?: string }> {
    return new Promise((resolve) => {
        const req = http.get(url, { timeout: 3000 }, (res) => {
            resolve({ ok: res.statusCode === 200 || res.statusCode === 304 });
        }).on('error', (err) => {
            resolve({ ok: false, error: err.message });
        }).on('timeout', () => {
            req.destroy();
            resolve({ ok: false, error: 'Timeout' });
        });
    });
}

async function runDiagnostics() {
    console.log('\n🔍 --- StudyAI System Diagnostics ---\n');

    // 1. Database (PostgreSQL)
    const dbStatus = await checkPort(5432);
    console.log(`[DB] PostgreSQL (5432): ${dbStatus ? '✅ Running' : '❌ Stopped'}`);

    // 2. Backend Server
    const backendResult = await checkHttp('http://127.0.0.1:4000/health');
    console.log(`[Backend] API Server (4000): ${backendResult.ok ? '✅ Healthy' : '❌ Down'}${backendResult.error ? ` (${backendResult.error})` : ''}`);

    // 3. Frontend Server
    const frontendStatus = await checkPort(5173);
    console.log(`[Frontend] Vite Server (5173): ${frontendStatus ? '✅ Running' : '❌ Stopped'}`);

    // 4. Cloudflare Tunnel Process
    let tunnelProcess = '❌ Not Found';
    try {
        const output = execSync('tasklist').toString();
        if (output.toLowerCase().includes('cloudflared.exe')) {
            tunnelProcess = '✅ Running';
        }
    } catch (e) { }
    console.log(`[Tunnel] cloudflared.exe: ${tunnelProcess}`);

    console.log('\n--------------------------------------');
    if (dbStatus && frontendStatus && backendResult.ok && tunnelProcess.includes('✅')) {
        console.log('✨ All systems are go! External access should be working.\n');
    } else {
        console.log('⚠️  Some issues detected. Please check troubleshoot.md for fixes.\n');
    }
}

runDiagnostics();
