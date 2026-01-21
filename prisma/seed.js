/*
 * If you need to initialize your database with some data, you may write a script
 * to do so here.
 */
'use strict';

const { PrismaClient, RoleType } = require('@prisma/client');
const prisma = new PrismaClient();
const bcrypt = require('bcrypt');

async function createRegularUser(verified, activated, suspicious) {
    try {
        const regularUser = await prisma.user.create({
            data: {
                role: RoleType.regular,
                name: 'Suspicious Lickity',
                utorid: 'lickity3',
                email: 'sus.lickity@mail.utoronto.ca',
                password: await bcrypt.hash('Abcdef1!', 10),
                verified,
                activated,
                suspicious,
            },
        });
        console.log(regularUser);
    } catch (err) {
        console.error(err);
    }
}

async function createCashierUser(verified, activated, suspicious) {
    try {
        const cashierUser = await prisma.user.create({
            data: {
                role: RoleType.cashier,
                name: 'Tyler the Cashier',
                utorid: 'goblin7',
                email: 'fuckthefreeworld@mail.utoronto.ca',
                password: await bcrypt.hash('Abcdef1!', 10),
                verified,
                activated,
                suspicious,
            },
        });
        console.log(cashierUser);
    } catch (err) {
        console.error(err);
    }
}

async function createManagerUser(verified, activated, suspicious) {
    try {
        const managerUser = await prisma.user.create({
            data: {
                role: RoleType.manager,
                name: 'Toronto Mans',
                utorid: 'idkfam7',
                email: 'twotwosmywordfam@mail.utoronto.ca',
                password: await bcrypt.hash('Abcdef1!', 10),
                verified,
                activated,
                suspicious,
            },
        });
        console.log(managerUser);
    } catch (err) {
        console.error(err);
    }
}

// createRegularUser(true, true, false);
// createCashierUser(true, true, false);
createManagerUser(true, true, false);
