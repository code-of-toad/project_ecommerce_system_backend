// Imports
const express = require('express');
const { authenticateJwt } = require('../middleware/authentication');
const { createPurchaseTrx } = require('../controllers/transactions');

// Instantiate router object
const transactionsRouter = express.Router();
// Define the routes
transactionsRouter.post('/', authenticateJwt, createPurchaseTrx);
// transactionsRouter.get('/', (req, res) => {});
// transactionsRouter.get('/:transactionId', (req, res) => {});
// transactionsRouter.patch('/:transactionId/suspicious', (req, res) => {});
// transactionsRouter.patch('/:transactionId/processed', (req, res) => {});

// Exports
module.exports = transactionsRouter;
