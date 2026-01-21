// dotenv
require('dotenv').config();
const JWT_SECRET = process.env.JWT_SECRET;
// prisma
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Exports
module.exports = {
    JWT_SECRET,
    prisma,
};
