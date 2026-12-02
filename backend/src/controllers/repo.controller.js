const mongoose = require("mongoose");
const Repository = require("../models/repo.model");
const User = require("../models/user.model");
const Issue = require("../models/issue.model");
const PullRequest = require("../models/pullRequest.model");
const { canReadRepository } = require("../middleware/authorize.middleware");

async function createRepository(req, res) {
    const { name, content, description, visibility } = req.body;
    const owner = req.user?.id;

    try {
        if (!name || !String(name).trim()) {
            return res.status(400).json({ error: "Repository name is required!" });
        }

        if (!owner || !mongoose.Types.ObjectId.isValid(owner)) {
            return res.status(401).json({ error: "Authenticated owner is required!" });
        }

        const sanitizedContent = Array.isArray(content)
            ? content.map((item) => String(item))
            : typeof content === "string" && content.trim()
                ? [content]
                : [];

        const newRepository = new Repository({
            name: String(name).trim(),
            description: description ? String(description) : "",
            visibility: visibility !== undefined ? Boolean(visibility) : true,
            owner,
            content: sanitizedContent,
            issues: [],
        });

        const result = await newRepository.save();
        await User.findByIdAndUpdate(owner, { $addToSet: { repositories: result._id } });

        const io = req.app.get("io");
        if (io) {
            io.emit("repoCreated", { repositoryID: result._id, name: result.name, owner });
        }

        return res.status(201).json({
            message: "Repository created!",
            repositoryID: result._id,
            repository: result,
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error: "You already have a repository with this name!" });
        }
        console.error("Error during repository creation:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function getAllRepositories(req, res) {
    try {
        const filter = req.user?.id
            ? { $or: [{ visibility: { $ne: false } }, { owner: req.user.id }] }
            : { visibility: { $ne: false } };

        const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
        if (!hasPagination) {
            const repositories = await Repository.find(filter)
                .populate("owner", "username")
                .populate("issues")
                .sort({ createdAt: -1 });
            return res.json(repositories);
        }

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            Repository.find(filter)
                .populate("owner", "username")
                .populate("issues")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Repository.countDocuments(filter),
        ]);

        return res.json({
            items,
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        });
    } catch (err) {
        console.error("Error during fetching repositories:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function fetchRepositoryById(req, res) {
    const repoID = req.params.id;
    try {
        const repository = await Repository.findById(repoID)
            .populate("owner", "username")
            .populate("issues");

        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }

        if (!canReadRepository(repository, req.user?.id)) {
            return res.status(403).json({ error: "Forbidden: this repository is private" });
        }

        return res.json(repository);
    } catch (err) {
        console.error("Error during fetching repository:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function fetchRepositoryByName(req, res) {
    const { name } = req.params;
    try {
        const filter = req.user?.id
            ? { name, $or: [{ visibility: { $ne: false } }, { owner: req.user.id }] }
            : { name, visibility: { $ne: false } };

        const repositories = await Repository.find(filter)
            .populate("owner", "username")
            .populate("issues");

        return res.json(repositories);
    } catch (err) {
        console.error("Error during fetching repository by name:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function fetchRepositoriesForCurrentUser(req, res) {
    const userId = req.params.userID || req.params.userId;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ error: "Invalid User ID!" });
    }

    try {
        const isSelf = req.user?.id === userId;
        const filter = isSelf
            ? { owner: userId }
            : { owner: userId, visibility: { $ne: false } };

        const repositories = await Repository.find(filter)
            .populate("owner", "username")
            .sort({ createdAt: -1 });

        return res.json({ repositories });
    } catch (err) {
        console.error("Error during fetching user repositories:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function updateRepositoryById(req, res) {
    const { content, description, name } = req.body;

    try {
        const repository = req.repository || (await Repository.findById(req.params.id));
        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }

        if (name !== undefined && String(name).trim()) {
            repository.name = String(name).trim();
        }
        if (description !== undefined) {
            repository.description = String(description);
        }
        if (content !== undefined) {
            if (Array.isArray(content)) {
                repository.content.push(...content.map((item) => String(item)));
            } else if (typeof content === "string" && content.trim() !== "") {
                repository.content.push(content);
            }
        }

        const updatedRepository = await repository.save();

        const io = req.app.get("io");
        if (io) {
            io.to(`repo:${updatedRepository._id}`).emit("repoUpdated", updatedRepository);
        }

        return res.json({
            message: "Repository updated successfully!",
            repository: updatedRepository,
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error: "You already have a repository with this name!" });
        }
        console.error("Error during updating repository:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function toggleVisibilityById(req, res) {
    try {
        const repository = req.repository || (await Repository.findById(req.params.id));
        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }

        repository.visibility = !repository.visibility;
        const updatedRepository = await repository.save();

        return res.json({
            message: "Repository visibility toggled successfully!",
            repository: updatedRepository,
        });
    } catch (err) {
        console.error("Error during toggling visibility:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function deleteRepositoryById(req, res) {
    const { id } = req.params;

    try {
        const repository = await Repository.findByIdAndDelete(id);
        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }

        await Promise.all([
            Issue.deleteMany({ repository: id }),
            PullRequest.deleteMany({ repository: id }),
            User.findByIdAndUpdate(repository.owner, { $pull: { repositories: id } }),
            User.updateMany({ starRepos: id }, { $pull: { starRepos: id } }),
        ]);

        return res.json({ message: "Repository deleted successfully!" });
    } catch (err) {
        console.error("Error during deleting repository:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

module.exports = {
    createRepository,
    getAllRepositories,
    fetchRepositoryById,
    fetchRepositoryByName,
    fetchRepositoriesForCurrentUser,
    updateRepositoryById,
    toggleVisibilityById,
    deleteRepositoryById,
};
