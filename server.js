const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());

const notebooks = new Map();

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/notebooks/:id', (req, res) => {
    const notebook = notebooks.get(req.params.id) || {
        id: req.params.id,
        content: '<p>欢迎使用协作笔记本！</p>',
        title: '新笔记',
        lastModified: new Date()
    };
    res.json(notebook);
});

app.put('/api/notebooks/:id', (req, res) => {
    const { content, title } = req.body;
    notebooks.set(req.params.id, {
        id: req.params.id,
        content,
        title: title || '未命名笔记',
        lastModified: new Date()
    });
    res.json({ success: true });
});

io.on('connection', (socket) => {
    console.log('用户连接:', socket.id);

    socket.on('join_notebook', (data) => {
        socket.join(data.notebookId);
        
        const currentContent = notebooks.get(data.notebookId) || {
            content: '<p>欢迎使用协作笔记本！</p>',
            title: '新笔记'
        };
        
        socket.emit('initial_content', currentContent);
        
        socket.to(data.notebookId).emit('user_joined', {
            userId: socket.id,
            message: '有新用户加入了协作'
        });
    });

    socket.on('content_update', (data) => {
        notebooks.set(data.notebookId, {
            id: data.notebookId,
            content: data.content,
            title: data.title || '未命名笔记',
            lastModified: new Date()
        });
        
        socket.to(data.notebookId).emit('content_updated', {
            content: data.content,
            title: data.title,
            userId: socket.id
        });
    });

    socket.on('disconnect', () => {
        console.log('用户断开连接:', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`);
});