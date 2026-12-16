const express = require('express');
const path = require('node:path');
const apiRoutes = require('./routes');
const cors = require('./middleware/cors');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandlers');

const app = express();

app.use(cors);
app.use(express.json());
app.use('/uploads/profile-photos', express.static(
    process.env.PROFILE_PHOTO_UPLOAD_DIR
        ? path.resolve(process.env.PROFILE_PHOTO_UPLOAD_DIR)
        : path.resolve(__dirname, '../uploads/profile-photos'),
    {
        dotfiles: 'deny',
        index: false,
        setHeaders(res) {
            res.setHeader('X-Content-Type-Options', 'nosniff');
        },
    },
));
app.use('/api/v1', apiRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
