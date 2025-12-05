const express = require('express');
const bodyParser = require('body-parser');
const _ = require('lodash');
const mongoose = require('mongoose');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);
const PORT = 3000;

app.use(bodyParser.json());
app.use(express.static('public'));

// 简单的内存存储（替代数据库用于演示）
let tasks = [];
let taskIdCounter = 1;

app.get('/api/tasks', (req, res) => {
    res.json(tasks);
});

app.post('/api/tasks', (req, res) => {
    const newTask = {
        id: taskIdCounter++,
        title: req.body.title,
        description: req.body.description,
        completed: false,
        createdAt: new Date(),
        updatedAt: new Date()
    };

    tasks.push(newTask);

    // 实时通知所有客户端
    io.emit('task-added', newTask);

    res.json(newTask);
});

app.put('/api/tasks/:id', (req, res) => {
    const taskId = parseInt(req.params.id);
    const taskIndex = _.findIndex(tasks, { id: taskId });

    if (taskIndex === -1) {
        return res.status(404).json({ error: '任务未找到' });
    }

    tasks[taskIndex] = {
        ...tasks[taskIndex],
        ...req.body,
        updatedAt: new Date()
    };

    io.emit('task-updated', tasks[taskIndex]);
    res.json(tasks[taskIndex]);
});

app.delete('/api/tasks/:id', (req, res) => {
    const taskId = parseInt(req.params.id);
    const taskIndex = _.findIndex(tasks, { id: taskId });

    if (taskIndex === -1) {
        return res.status(404).json({ error: '任务未找到' });
    }

    const deletedTask = tasks[taskIndex];
    tasks.splice(taskIndex, 1);

    io.emit('task-deleted', deletedTask);
    res.json({ message: '任务已删除' });
});

// Socket.IO 连接处理
io.on('connection', (socket) => {
    console.log('用户已连接');

    socket.on('disconnect', () => {
        console.log('用户已断开连接');
    });
});

server.listen(PORT, () => {
    console.log(`任务管理应用运行在 http://localhost:${PORT}`);
});