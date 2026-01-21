const { UserService } = require('../services/users');
const { TransactionService } = require('../services/transactions');
const { PromotionService } = require('../services/promotions');
const {
    checkExtraFields,
    isString,
    isBool,
    isValidName,
    isValidEmail,
    isValidPassword,
    isValidBirthday,
    isValidUtoridLength,
    isValidDollarAmount,
    isQueryValidBool,
    isQueryValidInt,
} = require('../helpers/payload-validation');
const { calcPoints } = require('../helpers/points');

async function createPurchaseTrx(req, res) {
    const clearance = req.user.role;
    const { utorid, type, spent, relatedId, promotionIds, remark } = req.body;
    let { amount } = req.body;
    // ------------------------------------------------
    // If user has no clearance, send 403 Forbidden
    // ------------------------------------------------
    if (clearance === 'regular') {
        res.status(403).json({ message: 'Unauthorized' });
        return;
    }
    if (clearance === 'cashier' && type === 'adjustment') {
        res.status(403).json({ message: 'Unauthorized: Cashiers cannot adjust transactions' });
        return;
    }
    // ------------------------------------------------
    // If request body is invalid, send 400 Bad Request
    // ------------------------------------------------
    // Check for unexpected fields
    const extra = checkExtraFields(
        ['utorid', 'type', 'spent', 'amount', 'relatedId', 'promotionIds', 'remark'],
        req.body,
    );
    if (extra.length > 0) {
        res.status(400).json({ message: `Unknown field(s): ${extra.join(', ')}` });
        return;
    }
    // Check for invalid trx `type`
    if (!['purchase', 'adjustment'].includes(type)) {
        res.status(400).json({ message: "type must be set to 'purchase' or 'adjustment'" });
        return;
    }
    // Check for invalid `utorid`
    if (utorid === undefined) {
        res.status(400).json({ message: 'utorid is required' });
        return;
    }
    if (!isValidUtoridLength(utorid)) {
        res.status(400).json({ message: 'utorid must be 7 or 8 characters' });
        return;
    }
    // Check for invalid `promotionIds`
    if (promotionIds !== undefined) {
        if (!Array.isArray(promotionIds)) {
            res.status(400).json({ message: 'promotionIds must be an array of integer values' });
            return;
        }
        for (const promoId of promotionIds) {
            if (!Number.isInteger(promoId)) {
                res.status(400).json({ message: 'All promotionIds must be integer values' });
                return;
            }
        }
    }
    // Check for invalid `remark`
    if (remark !== undefined && !isString(remark)) {
        res.status(400).json({ message: 'remark must be a string' });
        return;
    }
    // Payload validation for `purhcase` transactions
    if (type == 'purchase') {
        // Check for invalid `spent`
        if (spent === undefined) {
            res.status(400).json({ message: 'Purchase transaction: spent is required' });
            return;
        }
        if (!isValidDollarAmount(spent)) {
            res.status(400).json({
                message: 'spent must be a positive dollar amount with no more than two decimal places',
            });
            return;
        }
    }
    // Payload validation for `adjustment` transactions
    if (type == 'adjustment') {
        // Check for invalid `amount`
        if (amount === undefined) {
            res.status(400).json({ message: 'Adjustment transaction: amount is required' });
            return;
        }
        if (!Number.isInteger(amount)) {
            res.status(400).json({ message: 'amount must be an integer value' });
            return;
        }
        // Check for invalid `relatedId`
        if (!relatedId) {
            res.status(400).json({ message: 'Adjustment transaction: relatedId is required' });
            return;
        }
        if (!Number.isInteger(relatedId)) {
            res.status(400).json({ message: 'relatedId must be an integer value' });
            return;
        }
    }
    // ------------------------------------------------
    try {
        // Get customer
        const customer = await UserService.getUserAndRelations(utorid);
        // If utorid refers to a non-existing customer, send 400: Bad Request
        if (!customer) {
            res.status(400).json({ message: `No customer with utorid=${utorid}` });
            return;
        }
        // Get a list of all requested promos (must check if any invalid)
        let promos;
        let promoIdsToConnect = [];
        if (promotionIds !== undefined) {
            promos = await Promise.all(promotionIds.map((id) => PromotionService.getPromo(id)));
            // Check for any invalid promo
            for (const promo of promos) {
                // If a promo ID doesn't exist, send 400: Bad Request
                if (!promo) {
                    res.status(400).json({ message: 'A specified promotion (possibly more) does not exist' });
                    return;
                }
                // If a promo ID has been used, send 400: Bad Request
                if (customer.promotions.some((usedPromo) => usedPromo.id === promo.id)) {
                    res.status(400).json({ message: `Customer already used promotionId=${promo.id}` });
                    return;
                }
                // For automatic promotions:
                if (promo.type == 'automatic') {
                    // If a promotion hasn't started yet, send 400: Bad Request
                    if (promo.startTime > new Date()) {
                        res.status(400).json({
                            message: `Promotional period has not started for promotionId=${promo.id}`,
                        });
                        return;
                    }
                    // If a promo ID expired, send 400: Bad Request
                    if (promo.endTime < new Date()) {
                        res.status(400).json({ message: `promotionId=${promo.id} has expired` });
                        return;
                    }
                    // If a promo ID specifies a minSpending greater than spent, send 404 Bad Request
                    if (promo.minSpending > spent) {
                        res.status(400).json({
                            message: `promotionId=${promo.id} requires a minimum spending of $${promo.minSpending}`,
                        });
                        return;
                    }
                }
            }
            // // All good: Connect all specified promo ID's to customer DB
            // await Promise.all(
            //     promotionIds.map(promoId => UserService.addPromoToUser(utorid, promoId))
            // );
            // Promotions to connect to the new trx (and customer) by id
            promoIdsToConnect = promotionIds.map((id) => ({ id }));
            // Connect all specified promo ID's to customer DB
            await UserService.addPromosToUser(utorid, promoIdsToConnect);
        }
        // console.log(promos);
        // PURCHASE:
        if (type === 'purchase') {
            // Calculate total points earned
            let earned = calcPoints(spent);
            if (promotionIds !== undefined) {
                for (const promo of promos) {
                    earned += calcPoints(spent, promo.rate);
                }
            }
            const suspicious = req.user.role === 'cashier' && req.user.suspicious === true ? true : false;
            // Create a new trx
            const trxData = {
                utorid,
                type,
                spent,
                earned,
                remark: remark !== undefined ? remark : '',
                suspicious,
                createdBy: req.user.utorid,
                promotions: { connect: promoIdsToConnect },
            };
            const newTrx = await TransactionService.createTrx(trxData);
            console.log(newTrx);
            // Update customer points (or not)
            let customerPts = earned;
            if (req.user.role === 'cashier' && req.user.suspicious === true) {
                customerPts = 0;
            }
            await UserService.updatePoints(utorid, customerPts);
            // Build payload & send
            res.status(200).json({
                id: newTrx.id,
                utorid: newTrx.id,
                type: newTrx.type,
                spent: newTrx.spent,
                earned: newTrx.earned,
                remark: newTrx.remark,
                promotionids: promotionIds !== undefined ? promotionIds : [],
                createdBy: newTrx.createdBy,
            });
            return;
        }
        // ADJUSTMENT:
        if (type === 'adjustment') {
            // Get the related transaction by relatedId
            const relatedTrx = await TransactionService.getTrx(relatedId);
            // If relatedId refers to a non-existing trx, send 400: Bad Request
            if (!relatedTrx) {
                res.status(400).json({ message: `Invalid relatedId: Transaction ID=${relatedId} does not exist` });
                return;
            }
            // Calculate total amount (points) adjusted
            if (promotionIds !== undefined) {
                for (const promo of promos) {
                    amount += calcPoints(relatedTrx.spent, promo.rate);
                }
            }
            // Create the adjustment transaction
            const adjTrx = await TransactionService.createTrx({
                utorid,
                type,
                amount,
                remark: remark !== undefined ? remark : '',
                relatedId,
                createdBy: req.user.utorid,
                promotions: { connect: promoIdsToConnect },
            });
            // Update customer points
            await UserService.updatePoints(utorid, amount);
            // Build payload & send
            res.status(200).json({
                id: adjTrx.id,
                utorid: adjTrx.utorid,
                amount: adjTrx.amount,
                type: adjTrx.type,
                remark: adjTrx.remark,
                promotionids: promotionIds !== undefined ? promotionIds : [],
                createdBy: adjTrx.createdBy,
            });
            return;
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
        return;
    }
}

module.exports = {
    createPurchaseTrx,
};
