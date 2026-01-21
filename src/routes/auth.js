// Imports
const express = require('express');
const { issueJwt } = require('../controllers/issue-jwt');
const { requestPasswordReset, resetPassword } = require('../controllers/reset-password');

// Instantiate router object
const authRouter = express.Router();
// Define the routes
authRouter.post('/tokens', issueJwt);
authRouter.post('/resets', requestPasswordReset);
authRouter.post('/resets/:resetToken', resetPassword);

// Exports
module.exports = authRouter;
