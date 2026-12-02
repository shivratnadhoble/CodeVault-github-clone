const mongoose = require("mongoose");
const PullRequest = require("../models/pullRequest.model");
const Repository = require("../models/repo.model");
const { canReadRepository } = require("../middleware/authorize.middleware");

async function createPullRequest(req, res) {
    const repoId = req.params.id || req.body.repositoryId;
    const { title, description, sourceBranch, targetBranch } = req.body;

    if (!repoId || !mongoose.Types.ObjectId.isValid(repoId)) {
        return res.status(400).json({ error: "Valid repository ID is required" });
    }
    if (!title || !String(title).trim()) {
        return res.status(400).json({ error: "Pull request title is required" });
    }

    const src = String(sourceBranch || "feature").trim();
    const tgt = String(targetBranch || "main").trim();
    if (!src || !tgt || src === tgt) {
        return res.status(400).json({ error: "Source and target branches must be non-empty and different" });
    }

    try {
        const repository = await Repository.findById(repoId);
        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }
        if (!canReadRepository(repository, req.user?.id)) {
            return res.status(403).json({ error: "Forbidden: cannot open pull request on private repository" });
        }

        const pr = new PullRequest({
            title: String(title).trim(),
            description: description ? String(description).trim() : "",
            sourceBranch: src,
            targetBranch: tgt,
            repository: repository._id,
            author: req.user.id,
        });

        await pr.save();
        await pr.populate("author", "username");

        const io = req.app.get("io");
        if (io) {
            io.to(`repo:${repository._id}`).emit("prCreated", pr);
        }

        return res.status(201).json(pr);
    } catch (err) {
        console.error("Error creating pull request:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function getRepoPullRequests(req, res) {
    const { id } = req.params;
    try {
        const repository = await Repository.findById(id);
        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }
        if (!canReadRepository(repository, req.user?.id)) {
            return res.status(403).json({ error: "Forbidden: private repository" });
        }

        const prs = await PullRequest.find({ repository: id })
            .populate("author", "username")
            .populate("mergedBy", "username")
            .sort({ createdAt: -1 });

        return res.json(prs);
    } catch (err) {
        console.error("Error fetching repository pull requests:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function getUserPullRequests(req, res) {
    try {
        const ownedRepos = await Repository.find({ owner: req.user.id }).select("_id");
        const repoIds = ownedRepos.map((r) => r._id);

        const prs = await PullRequest.find({
            $or: [{ repository: { $in: repoIds } }, { author: req.user.id }],
        })
            .populate("repository", "name")
            .populate("author", "username")
            .populate("mergedBy", "username")
            .sort({ createdAt: -1 });

        return res.json(prs);
    } catch (err) {
        console.error("Error fetching user pull requests:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function updatePullRequest(req, res) {
    const { id } = req.params;
    const { title, description, status } = req.body;

    try {
        const pr = await PullRequest.findById(id);
        if (!pr) {
            return res.status(404).json({ error: "Pull request not found!" });
        }

        const repository = await Repository.findById(pr.repository);
        const isOwner = repository && repository.owner.toString() === req.user.id;
        const isAuthor = pr.author.toString() === req.user.id;

        if (!isOwner && !isAuthor) {
            return res.status(403).json({ error: "Forbidden: only the repository owner or PR author can modify this pull request" });
        }

        if (status !== undefined) {
            if (!["open", "closed", "merged"].includes(status)) {
                return res.status(400).json({ error: "Status must be open, closed, or merged" });
            }
            if (status === "merged") {
                if (!isOwner) {
                    return res.status(403).json({ error: "Forbidden: only the repository owner can merge pull requests" });
                }
                if (pr.status === "merged") {
                    return res.status(400).json({ error: "Pull request is already merged" });
                }
                pr.mergedBy = req.user.id;
                pr.mergedAt = new Date();
            }
            pr.status = status;
        }

        if (title !== undefined && String(title).trim()) {
            pr.title = String(title).trim();
        }
        if (description !== undefined) {
            pr.description = String(description).trim();
        }

        await pr.save();
        await pr.populate([
            { path: "author", select: "username" },
            { path: "mergedBy", select: "username" },
            { path: "repository", select: "name" },
        ]);

        const io = req.app.get("io");
        if (io) {
            io.to(`repo:${pr.repository._id || pr.repository}`).emit("prUpdated", pr);
        }

        return res.json({ message: "Pull request updated", pullRequest: pr });
    } catch (err) {
        console.error("Error updating pull request:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function deletePullRequest(req, res) {
    const { id } = req.params;
    try {
        const pr = await PullRequest.findById(id);
        if (!pr) {
            return res.status(404).json({ error: "Pull request not found!" });
        }

        const repository = await Repository.findById(pr.repository);
        const isOwner = repository && repository.owner.toString() === req.user.id;
        const isAuthor = pr.author.toString() === req.user.id;

        if (!isOwner && !isAuthor) {
            return res.status(403).json({ error: "Forbidden: cannot delete this pull request" });
        }

        await PullRequest.findByIdAndDelete(id);
        return res.json({ message: "Pull request deleted" });
    } catch (err) {
        console.error("Error deleting pull request:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

module.exports = {
    createPullRequest,
    getRepoPullRequests,
    getUserPullRequests,
    updatePullRequest,
    deletePullRequest,
};
