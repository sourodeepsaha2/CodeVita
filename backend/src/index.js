const crypto = require('node:crypto');
const express = require('express')
const app = express();
require('dotenv').config();
const mongoose = require('mongoose');
const main = require('./config/db')
const cookieParser = require('cookie-parser');
const authRouter = require("./routes/userAuth");
const redisClient = require('./config/redis');
const User = require('./models/user');
const Reflection = require('./models/reflection');
const problemRouter = require("./routes/problemCreator")
const submitRouter = require('./routes/submit');
const reflectionRouter = require('./routes/reflection');
const progressRouter = require('./routes/progress');


app.disable('x-powered-by');
app.use((req, res, next) => {
    const incomingId = req.get('x-request-id');
    const requestId = incomingId && /^[a-zA-Z0-9._-]{1,64}$/.test(incomingId)
        ? incomingId
        : crypto.randomUUID();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
});
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

const frontendOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin === frontendOrigin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
        if (origin !== frontendOrigin) return res.sendStatus(403);
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
        return res.sendStatus(204);
    }
    return next();
});

app.get('/health', (_req, res) => {
    const databaseReady = mongoose.connection.readyState === 1;
    const redisReady = redisClient.isReady;
    const ready = databaseReady && redisReady;
    res.status(ready ? 200 : 503).json({
        status: ready ? 'ok' : 'starting',
        uptimeSeconds: Math.floor(process.uptime()),
        checks: { database: databaseReady, redis: redisReady },
    });
});

app.use('/user',authRouter);
app.use('/problem',problemRouter);
app.use('/submission',submitRouter);
app.use('/journal',reflectionRouter);
app.use('/progress',progressRouter);

app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found.' });
});

const startServer = async () => {
    const port = Number(process.env.PORT) || 3000;

    try {
        if (!process.env.DB_CONNECT_STRING) throw new Error('DB_CONNECT_STRING is required');
        if (!process.env.JWT_KEY) throw new Error('JWT_KEY is required');

        await main();
        await Promise.all([User.init(), Reflection.init()]);
        const indexes = await User.collection.indexes();
        const legacySolvedIndex = indexes.find((index) => index.unique && index.key?.problemSolved);
        if (legacySolvedIndex) {
            await User.collection.dropIndex(legacySolvedIndex.name);
            console.log('Removed obsolete unique index from solved problems.');
        }
        await redisClient.connect();
        const server = app.listen(port, '0.0.0.0', () => {
            console.log(`AlgoLog API listening on port ${port}`);
        });

        const handleShutdown = async (signal) => {
            console.log(`Received ${signal}. Shutting down gracefully...`);
            server.close(async () => {
                if (redisClient.isOpen) await redisClient.quit().catch(() => {});
                await mongoose.disconnect().catch(() => {});
                console.log('AlgoLog API terminated cleanly.');
                process.exit(0);
            });
        };

        process.on('SIGTERM', () => handleShutdown('SIGTERM'));
        process.on('SIGINT', () => handleShutdown('SIGINT'));
    } catch (error) {
        console.error('AlgoLog API failed to start:', error.message);
        if (redisClient.isOpen) redisClient.destroy();
        await mongoose.disconnect().catch(() => {});
        process.exitCode = 1;
    }
};

startServer();
