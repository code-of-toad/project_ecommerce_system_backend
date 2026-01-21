const { prisma } = require('../config');

class TransactionService {
    static createTrx(data) {
        return prisma.transaction.create({
            data,
        });
    }
    static getTrx(id) {
        return prisma.transaction.findUnique({
            where: { id },
        });
    }
}

module.exports = {
    TransactionService,
};
