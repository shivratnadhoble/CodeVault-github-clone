const jwt = require("jsonwebtoken");

/**
 * Extracts and verifies a Bearer access JWT from the Authorization header.
 * Rejects refresh tokens and invalid/missing tokens.
 */
const authMiddleware = (req, res, next) => {
    const authHeader = req.header("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "No token, authorization denied" });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return res.status(401).json({ message: "No token, authorization denied" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
        if (decoded.tokenType === "refresh") {
            return res.status(401).json({ message: "Refresh token cannot be used for API access" });
        }
        req.user = decoded;
        return next();
    } catch {
        return res.status(401).json({ message: "Token is not valid" });
    }
};

/**
 * Populates req.user when a valid Bearer access token is present, without blocking
 * anonymous requests on public read endpoints.
 */
const optionalAuthMiddleware = (req, _res, next) => {
    const authHeader = req.header("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return next();
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return next();
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
        if (decoded.tokenType !== "refresh") {
            req.user = decoded;
        }
    } catch {
        // Ignore invalid optional token; req.user stays undefined
    }
    return next();
};

module.exports = authMiddleware;
module.exports.authMiddleware = authMiddleware;
module.exports.optionalAuthMiddleware = optionalAuthMiddleware;
