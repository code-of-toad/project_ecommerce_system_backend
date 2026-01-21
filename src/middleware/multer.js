// multer
const multer = require('multer');
const multerUpload = multer({
    dest: 'uploads/avatars/',
    fileFilter: (req, file, cb) => {
        // Accept only image files (by MIME type)
        if (!file.mimetype.startsWith('image/')) {
            cb(new Error('Only image files are allowed'));
        } else {
            cb(null, true);
        }
    },
});

// Express recognizes this as an error-handling middleware (4 parameters)
// --> Only runs when a previous middleware (like MulterUpload) throws an error
function multerErrorHandler(err, req, res, next) {
    // Multer-specific errors
    if (err instanceof multer.MulterError) {
        res.status(400).json({ message: err.message });
        return;
    } else if (err) {
        // Custom fileFilter errors
        res.status(400).json({ message: err.message });
        return;
    } else {
        next();
    }
}

module.exports = {
    multerUpload,
    multerErrorHandler,
};
