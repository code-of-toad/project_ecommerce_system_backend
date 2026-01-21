const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const { UserService } = require('../services/users');
const { ResetTokenService } = require('../services/reset-token');
const {
    checkExtraFields,
    isString,
    isBool,
    isValidName,
    isValidEmail,
    isValidPassword,
    isValidBirthday,
    isValidUtoridLength,
    isQueryValidBool,
    isQueryValidInt,
} = require('../helpers/payload-validation');

async function registerUser(req, res) {
    // console.log(req.auth); // Decoded JWT payload
    // console.log(req.user); // Logged-in user
    // console.log(req.body); // New user to be created
    const clearance = req.user.role;
    const { utorid, name, email } = req.body;
    // ------------------------------------------------
    // If user has no clearance, send 403 Forbidden
    // ------------------------------------------------
    if (clearance === 'regular') {
        res.status(403).json({ message: 'Unauthorized' });
        return;
    }
    // ------------------------------------------------
    // If request body is invalid, send 400 Bad Request
    // ------------------------------------------------
    // Check for unexpected fields
    const extra = checkExtraFields(['utorid', 'name', 'email'], req.body);
    if (extra.length > 0) {
        res.status(400).json({ message: `Unknown field(s): ${extra.join(', ')}` });
        return;
    }
    // Check for missing fields
    if (utorid === undefined) {
        res.status(400).json({ message: 'utorid is required' });
        return;
    }
    if (name === undefined) {
        res.status(400).json({ message: 'name is required' });
        return;
    }
    if (email === undefined) {
        res.status(400).json({ message: 'email is required' });
        return;
    }
    // Check for invalid field type
    if (!isString(utorid) || !isString(name) || !isString(email)) {
        res.status(400).json({ message: 'utorid, password, and email must be strings' });
        return;
    }
    // Check for invalid utorid (must be 7 or 8 characters)
    if (!isValidUtoridLength(utorid)) {
        res.status(400).json({ message: 'utorid must be 7 or 8 characters' });
        return;
    }
    // Check for invalid name (must be 1-50 characters)
    if (!isValidName(name)) {
        res.status(400).json({ message: 'name must be 1-50 characters' });
        return;
    }
    // Check for invalid email (must have correct domain)
    if (!isValidEmail(email)) {
        res.status(400).json({ message: 'Invalid email' });
        return;
    }
    // ------------------------------------------------
    try {
        // If "new" user already exists, send 409 Conflict
        if (await UserService.getUser(utorid)) {
            res.status(409).json({ message: 'User already exists' });
            return;
        }
        // Create new user
        const newUser = await UserService.createUser({
            utorid,
            name,
            email,
            role: 'regular',
        });
        // Create new reset token, expires in 7d
        const resetToken = uuidv4();
        const expiresAt = new Date(Date.now() + 7 * 60 * 60 * 60 * 1000).toISOString();
        // Store new reset token in DB
        await ResetTokenService.createToken(utorid, resetToken, expiresAt);
        // All good: Send payload
        res.status(201).json({
            id: newUser.id,
            utorid,
            name,
            email,
            verified: newUser.verified,
            expiresAt,
            resetToken,
        });
        return;
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
        return;
    }
}

async function getUsersList(req, res) {
    // console.log(req.params); // URL route parameters
    // console.log(req.auth);   // Decoded JWT payload
    // console.log(req.user);   // Logged-in user
    // console.log(req.query);  // (Optional) Search filters
    const clearance = req.user.role;
    let { name, role, verified, activated, page = 1, limit = 10 } = req.query;
    // ------------------------------------------------
    // If user has no clearance, send 403 Forbidden
    // ------------------------------------------------
    if (!['manager', 'superuser'].includes(clearance)) {
        res.status(403).json({ message: 'Unauthorized' });
        return;
    }
    // ------------------------------------------------
    // If request body is invalid, send 400 Bad Request
    // ------------------------------------------------
    // // Check for empty payload
    // if (Object.keys(req.body).length === 0) {
    //     res.status(400).json({ message: 'Specify at least one filter category' });
    //     return;
    // }
    // Check for unexpected fields
    const extra = checkExtraFields(['name', 'role', 'verified', 'activated', 'page', 'limit'], req.query);
    if (extra.length > 0) {
        res.status(400).json({ message: `Unknown field(s): ${extra.join(', ')}` });
        return;
    }
    // Check for invalid field type
    if (verified !== undefined && !isQueryValidBool(verified)) {
        res.status(400).json({ message: 'verified must be "true" or "false"' });
        return;
    }
    if (activated !== undefined && !isQueryValidBool(activated)) {
        res.status(400).json({ message: 'activated must be "true" or "false"' });
        return;
    }
    if (!isQueryValidInt(page)) {
        res.status(400).json({ message: 'page must be an integer' });
        return;
    }
    if (!isQueryValidInt(limit)) {
        res.status(400).json({ message: 'limit must be an integer' });
        return;
    }
    // Check for invalid page or limit
    if (parseInt(page) < 1 || parseInt(limit) < 1) {
        res.status(400).json({ message: 'page and limit must be greater than zero' });
        return;
    }
    // Check for invalid name (must be 1-50 characters)
    if (name !== undefined && !isValidName(name)) {
        res.status(400).json({ message: 'name must be 1-50 characters' });
        return;
    }
    // Check for invalid role update choices
    if (role !== undefined && !['regular', 'cashier', 'manager', 'superuser'].includes(role)) {
        res.status(400).json({ message: 'role must be one of the following: regular, cashier, manager, superuser' });
        return;
    }
    // ------------------------------------------------
    try {
        // Convert queries into appropriate types
        page = parseInt(page);
        limit = parseInt(limit);
        verified = verified === 'true' ? true : verified === 'false' ? false : undefined;
        activated = activated === 'true' ? true : activated === 'false' ? false : undefined;
        // Pagination Logic
        const skip = (page - 1) * limit;
        const take = limit;
        // Filtering logic
        const where = {};
        if (name !== undefined) {
            where.OR = [{ name: { contains: name } }, { utorid: { contains: name } }];
        }
        if (role !== undefined) where.role = role;
        if (verified !== undefined) where.verified = verified;
        // if (activated !== undefined) where.activated = activated;
        if (activated === true) where.lastLogin = { not: null };
        if (activated === false) where.lastLogin = null;
        const select = {
            id: true,
            utorid: true,
            name: true,
            email: true,
            birthday: true,
            role: true,
            points: true,
            createdAt: true,
            lastLogin: true,
            verified: true,
            avatarUrl: true,
        };
        // Get users by filter
        const [count, results] = await Promise.all([
            UserService.getCountByFilter(where),
            UserService.getUsersByFilter(where, select, skip, take),
        ]);
        // The concurrency above makes things efficient as opposed to the
        // old code below. This works because the two promises are
        // independent of one another.
        //   const count = await UserService.getCountByFilter(where);
        //   const results = await UserService.getUsersByFilter(where, select, skip, take);

        // Build payload & send
        res.status(200).json({
            count,
            results,
        });
        return;
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
        return;
    }
}

async function getUser(req, res) {
    // const clearance = req.auth.role;
    const clearance = req.user.role;
    const { userId } = req.params;
    // ------------------------------------------------
    // If user has no clearance, send 403 Forbidden
    // ------------------------------------------------
    if (!['cashier', 'manager', 'superuser'].includes(clearance)) {
        res.status(403).json({ message: 'Unauthorized' });
        return;
    }
    // ------------------------------------------------
    // If request body is invalid, send 400 Bad Request
    // ------------------------------------------------
    // Check for unexpected query parameter(s)
    const extra = checkExtraFields([''], req.query);
    if (extra.length > 0) {
        res.status(400).json({ message: `Unknown URL queries: ${extra.join(', ')}` });
        return;
    }
    // ------------------------------------------------
    try {
        // Get user from DB by id
        const user = await UserService.getUserAndRelations(null, parseInt(userId));
        // Cashier => Build payload & send
        if (['cashier'].includes(clearance)) {
            res.status(200).json({
                id: user.id,
                utorid: user.utorid,
                name: user.name,
                points: user.points,
                verified: user.verified,
                promotions: user.promotions,
            });
            return;
        }
        // Manager+ => Build payload & send
        if (['manager', 'superuser'].includes(clearance)) {
            res.status(200).json({
                id: user.id,
                utorid: user.utorid,
                name: user.name,
                email: user.email,
                birthday: user.birthday,
                role: user.role,
                points: user.points,
                createdAt: user.createdAt,
                lastLogin: user.lastLogin,
                verified: user.verified,
                avatarUrl: user.avatarUrl,
                promotions: user.promotions,
            });
            return;
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
        return;
    }
}

async function updateUser(req, res) {
    const clearance = req.user.role;
    // const clearance = req.auth.role;
    const { userId } = req.params;
    const { email, verified, suspicious, role } = req.body;
    // ------------------------------------------------
    // If user has no clearance, send 403 Forbidden
    // ------------------------------------------------
    if (!['manager', 'superuser'].includes(clearance)) {
        res.status(403).json({ message: 'Unauthorized' });
        return;
    }
    // ------------------------------------------------
    // If request body is invalid, send 400 Bad Request
    // ------------------------------------------------
    // Check for empty payload
    if (Object.keys(req.body).length === 0) {
        res.status(400).json({ message: 'Specify user field(s) to update' });
        return;
    }
    // Check for proper route parameter
    if (!isQueryValidInt(userId)) {
        res.status(404).json({ message: 'Page not found' });
        return;
    }
    // Check for unexpected fields
    const extra = checkExtraFields(['email', 'verified', 'suspicious', 'role'], req.body);
    if (extra.length > 0) {
        res.status(400).json({ message: `Unknown field(s): ${extra.join(', ')}` });
        return;
    }
    // Check for invalid `email`
    if (email !== undefined) {
        if (!isString(email)) {
            res.status(400).json({ message: 'email must be a string' });
            return;
        }
        if (!isValidEmail(email)) {
            res.status(400).json({ message: 'Invalid email' });
            return;
        }
    }
    // Check for invalid `role`
    if (role !== undefined) {
        if (!isString(role)) {
            res.status(400).json({ message: 'role must be a string' });
            return;
        }
        if (!['regular', 'cashier', 'manager', 'superuser'].includes(role)) {
            res.status(400).json({
                message: 'role must be one of the following: regular, cashier, manager, superuser',
            });
            return;
        }
        if (clearance === 'manager' && ['manager', 'superuser'].includes(role)) {
            res.status(403).json({ message: `Not authorized to assign the role of ${role} to this user` });
            return;
        }
    }
    // Check for invalid `verified`
    if (verified !== undefined) {
        if (!isBool(verified)) {
            res.status(400).json({ message: 'verified must be a boolean' });
            return;
        }
        if (verified === false) {
            res.status(400).json({ message: 'verified must be set to true' });
            return;
        }
    }
    // Check for invalid `suspicious`
    if (suspicious !== undefined) {
        if (!isBool(suspicious)) {
            res.status(400).json({ message: 'suspicious must be a boolean' });
            return;
        }
    }
    // ------------------------------------------------
    try {
        // Get target user from DB
        const user = await UserService.getUser(null, parseInt(userId));
        // If route parameter is an id of a non-existing user, send 404: Not Found
        if (!user) {
            res.status(404).json({ message: `No user with id=${userId}` });
            return;
        }
        // When promoting a user to cashier, the initial value for
        // suspicious must be false. I.e., a suspicious user cannot
        // be a cashier. If user is suspicious, send 400 Bad Request
        if ((user.suspicious === true || suspicious === true) && role === 'cashier') {
            res.status(400).json({ message: 'A suspicious user cannot be assigned the role of cashier' });
            return;
        }
        // if (user.suspicious === true && user.role === 'regular' && role === 'cashier') {
        //     res.status(400).json({ message: 'A suspicious user cannot be assigned the role of cashier' });
        //     return;
        // }
        // Build payload
        const updatedFields = {};
        if (email !== undefined) {
            updatedFields.email = email;
        }
        if (verified !== undefined) {
            updatedFields.verified = true;
        }
        if (suspicious !== undefined) {
            updatedFields.suspicious = suspicious;
        }
        if (role !== undefined) {
            updatedFields.role = role;
        }
        await UserService.updateUserInfo(user.utorid, updatedFields);
        res.status(200).json({
            id: user.id,
            utorid: user.utorid,
            name: user.name,
            ...updatedFields,
        });
        return;
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
        return;
    }
}

async function updateCurrUser(req, res) {
    const { name, email, birthday, avatar } = req.body;
    const user = req.user;
    // ------------------------------------------------
    // If request body is invalid, send 400 Bad Request
    // ------------------------------------------------
    // Check for empty payload
    if (Object.keys(req.body).length === 0) {
        res.status(400).json({ message: 'Specify user field(s) to update' });
        return;
    }
    // Check for unexpected fields
    const extra = checkExtraFields(['name', 'email', 'birthday', 'avatar'], req.body);
    if (extra.length > 0) {
        res.status(400).json({ message: `Unknown field(s): ${extra.join(', ')}` });
        return;
    }
    // Check for invalid `name`
    if (name !== undefined) {
        if (!isString(name)) {
            res.status(400).json({ message: 'name must be a string' });
            return;
        }
        if (!isValidName(name)) {
            res.status(400).json({ message: 'name must be 1-50 characters' });
            return;
        }
    }
    // Check for invalid `email`
    if (email !== undefined) {
        if (!isString(email)) {
            res.status(400).json({ message: 'email must be a string' });
            return;
        }
        if (!isValidEmail(email)) {
            res.status(400).json({ message: 'Invalid email' });
            return;
        }
    }
    // Check for invalid `birthday`
    if (birthday !== undefined) {
        if (!isString(birthday)) {
            res.status(400).json({ message: 'birthday must be a string' });
            return;
        }
        if (!isValidBirthday(birthday)) {
            res.status(400).json({ message: "birthday must be a valid calendar date in the format of 'YYYY-MM-DD'" });
            return;
        }
    }
    // Check for invalid `avatar`
    if (avatar !== undefined) {
        if (!isString(avatar)) {
            res.status(400).json({ message: 'avatar must be a string' });
            return;
        }

        const isUrl = /^https?:\/\/.+\.(png|jpg|jpeg|gif|webp)$/i.test(avatar);
        const isBase64 = /^data:image\/(png|jpg|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar);

        if (!isUrl && !isBase64) {
            res.status(400).json({
                message: 'avatar must be a valid image URL or base64-encoded image string',
            });
            return;
        }
    }
    // ------------------------------------------------
    try {
        // Build payload
        const updatedFields = {};
        if (name !== undefined) {
            updatedFields.name = name;
        }
        if (email !== undefined) {
            updatedFields.email = email;
        }
        if (birthday !== undefined) {
            updatedFields.birthday = birthday;
        }
        if (avatar !== undefined) {
            updatedFields.avatarUrl = avatar;
        }
        const updatedUser = await UserService.updateUserInfo(user.utorid, updatedFields);
        res.status(200).json({
            id: updatedUser.id,
            utorid: updatedUser.utorid,
            name: updatedUser.name,
            email: updatedUser.email,
            birthday: updatedUser.birthday,
            role: updatedUser.role,
            points: updatedUser.points,
            createdAt: updatedUser.createdAt,
            lastLogin: updatedUser.lastLogin,
            verified: updatedUser.verified,
            avatarUrl: updatedUser.avatarUrl,
        });
        return;
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
        return;
    }
}

async function getCurrUser(req, res) {
    // ------------------------------------------------
    // If request body is invalid, send 400 Bad Request
    // ------------------------------------------------
    // Check for unexpected query parameter(s)
    const extra = checkExtraFields([''], req.query);
    if (extra.length > 0) {
        res.status(400).json({ message: `Unknown URL queries: ${extra.join(', ')}` });
        return;
    }
    // ------------------------------------------------
    try {
        const user = await UserService.getUserAndRelations(req.user.utorid);
        res.status(200).json({
            id: user.id,
            utorid: user.utorid,
            name: user.name,
            email: user.email,
            birthday: user.birthday,
            role: user.role,
            points: user.points,
            createdAt: user.createdAt,
            lastLogin: user.lastLogin,
            verified: user.verified,
            avatarUrl: user.avatarUrl,
            promotions: user.promotions,
        });
        return;
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
        return;
    }
}

async function updateCurrUserPassword(req, res) {
    const user = req.user;
    const { old: oldPW, new: newPW } = req.body;
    // ------------------------------------------------
    // If request body is invalid, send 400 Bad Request
    // ------------------------------------------------
    // Check for empty payload
    if (Object.keys(req.body).length === 0) {
        res.status(400).json({ message: 'You must enter both passwords' });
        return;
    }
    // Check for unexpected fields
    const extra = checkExtraFields(['old', 'new'], req.body);
    if (extra.length > 0) {
        res.status(400).json({ message: `Unknown field(s): ${extra.join(', ')}` });
        return;
    }
    // Check for invalid `oldPW`
    if (oldPW !== undefined) {
        res.status(400).json({ message: 'old (password) is required' });
        return;
    }
    if (!isString(oldPW)) {
        res.status(400).json({ message: `old (password) must be a string` });
        return;
    }
    // Check for invalid `oldPW`
    if (newPW !== undefined) {
        res.status(400).json({ message: 'new (password) is required' });
        return;
    }
    if (!isString(newPW)) {
        res.status(400).json({ message: `new (password) must be a string` });
        return;
    }
    if (!isValidPassword(newPW)) {
        res.status(400).json({
            message:
                'The new password must contain at least 8-20 characters, one uppercase, one lowercase, one number, and one special character',
        });
        return;
    }
    // ------------------------------------------------
    try {
        // If the old password doesn't match password in DB,
        // send 403: Forbidden
        const isMatch = bcrypt.compare(oldPW, user.password);
        if (!isMatch) {
            res.status(403).json({ message: 'Incorrect password' });
            return;
        }
        // bcrypt the new password & update
        const newPassword = await bcrypt.hash(newPW, 10);
        await UserService.updatePassword(user.utorid, newPassword);
        res.status(200).json({ error: 'Password change successful' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
        return;
    }
}

module.exports = {
    registerUser,
    getUsersList,
    getUser,
    updateUser,
    updateCurrUser,
    getCurrUser,
    updateCurrUserPassword,
};
