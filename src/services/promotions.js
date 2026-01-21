const { prisma } = require('../config');

class PromotionService {
    static createPromo(data) {
        return prisma.promotion.create({ data });
    }
    static getPromo(promoId) {
        return prisma.promotion.findUnique({
            where: { id: promoId },
        });
    }
}

module.exports = {
    PromotionService,
};

// const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
