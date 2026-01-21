// Imports
const express = require('express');
const { authenticateJwt } = require('../middleware/authentication');
// const { multerUpload, multerErrorHandler } = require('../middleware/multer');
const {
    registerUser,
    getUsersList,
    getUser,
    updateUser,
    updateCurrUser,
    getCurrUser,
    updateCurrUserPassword,
} = require('../controllers/users');

// Instantiate router object
const usersRouter = express.Router();
// Define the routes
usersRouter.post('/', authenticateJwt, registerUser);
usersRouter.get('/', authenticateJwt, getUsersList);
// usersRouter.patch('/me', authenticateJwt, multerUpload.single('avatar'), multerErrorHandler, updateCurrUser);
usersRouter.patch('/me', authenticateJwt, updateCurrUser);
usersRouter.get('/me', authenticateJwt, getCurrUser);
usersRouter.patch('/me/password', authenticateJwt, updateCurrUserPassword);
// usersRouter.post('/me/transactions', (req, res) => {
//     return;
// });
// usersRouter.get('/me/transactions', (req, res) => {
//     return;
// });
usersRouter.get('/:userId', authenticateJwt, getUser);
usersRouter.patch('/:userId', authenticateJwt, updateUser);
// usersRouter.post('/:userId/transactions', (req, res) => {
//     return;
// });

// Exports
module.exports = usersRouter;
