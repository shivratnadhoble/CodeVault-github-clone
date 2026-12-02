const mongoose = require("mongoose");
const Repository = require("../models/repo.model");

/**
 * Validates that a route parameter is a valid MongoDB ObjectId.
 */
const validateObjectId = (paramName = "id") => (req, res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
        return res.status(400).json({ error: `Invalid ${paramName} parameter` });
    }
    return next();
};

/**
 * Ensures the authenticated user owns the target repository.
 * Attaches the loaded repository document to req.repository.
 */
const authorizeRepoOwner = async (req, res, next) => {
    const repoId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(repoId)) {
        return res.status(400).json({ error: "Invalid repository ID" });
    }

    try {
        const repository = await Repository.findById(repoId);
        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }

        if (!req.user || repository.owner.toString() !== req.user.id) {
            return res.status(403).json({ error: "Forbidden: you do not own this repository" });
        }

        req.repository = repository;
        return next();
    } catch (err) {
        console.error("Authorization error:", err.message);
        return res.status(500).json({ error: "Server error during authorization" });
    }
};

/**
 * Helper to verify whether a user can read a repository (public or owner).
 */
const canReadRepository = (repository, userId) => {
    if (!repository) return false;
    if (repository.visibility !== false) return true;
    if (!userId) return false;
    const ownerId = repository.owner?._id
        ? repository.owner._id.toString()
        : repository.owner?.toString();
    return ownerId === userId;
};

module.exports = {
    validateObjectId,
    authorizeRepoOwner,
    canReadRepository,
};
