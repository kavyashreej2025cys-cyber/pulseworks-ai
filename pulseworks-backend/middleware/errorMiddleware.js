const errorMiddleware = (err, req, res, next) => {
    console.error(err);

    if (err.name === "MulterError") {
        return res.status(400).json({
            success: false,
            message:
                err.code === "LIMIT_FILE_SIZE"
                    ? "Each file must be 10 MB or smaller"
                    : err.code === "LIMIT_FILE_COUNT"
                    ? "Maximum 5 files allowed"
                    : err.message
        });
    }

    if (err.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }

    if (err.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "This email is already registered"
        });
    }

    res.status(err.status || 500).json({
        success: false,
        message: err.status
            ? err.message
            : "Internal Server Error"
    });
};

module.exports = errorMiddleware;