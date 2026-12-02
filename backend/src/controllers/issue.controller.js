const mongoose = require("mongoose");
const Repository = require("../models/repo.model");
const Issue = require("../models/issue.model");
const { canReadRepository } = require("../middleware/authorize.middleware");

async function createIssue(req, res) {
    const { title, description } = req.body;
    const repoId = req.params.id || req.body.repositoryId;

    if (!repoId || !mongoose.Types.ObjectId.isValid(repoId)) {
        return res.status(400).json({ error: "Valid repository ID is required" });
    }

    if (!title || !String(title).trim() || !description || !String(description).trim()) {
        return res.status(400).json({ error: "Title and description are required" });
    }

    try {
        const repository = await Repository.findById(repoId);
        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }

        if (!canReadRepository(repository, req.user?.id)) {
            return res.status(403).json({ error: "Forbidden: cannot create issue on private repository" });
        }

        const issue = new Issue({
            title: String(title).trim(),
            description: String(description).trim(),
            repository: repository._id,
            author: req.user?.id,
        });

        await issue.save();
        await Repository.findByIdAndUpdate(repository._id, { $addToSet: { issues: issue._id } });

        const io = req.app.get("io");
        if (io) {
            io.to(`repo:${repository._id}`).emit("issueCreated", issue);
        }

        return res.status(201).json(issue);
    } catch (err) {
        console.error("Error during issue creation:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function updateIssueById(req, res) {
    const { id } = req.params;
    const { title, description, status } = req.body;

    try {
        const issue = await Issue.findById(id);
        if (!issue) {
            return res.status(404).json({ error: "Issue not found!" });
        }

        const repository = await Repository.findById(issue.repository);
        const isRepoOwner = repository && repository.owner.toString() === req.user?.id;
        const isIssueAuthor = issue.author && issue.author.toString() === req.user?.id;

        if (!isRepoOwner && !isIssueAuthor) {
            return res.status(403).json({ error: "Forbidden: only the repository owner or issue author can update this issue" });
        }

        if (title !== undefined) {
            if (!String(title).trim()) {
                return res.status(400).json({ error: "Title cannot be empty" });
            }
            issue.title = String(title).trim();
        }
        if (description !== undefined) {
            if (!String(description).trim()) {
                return res.status(400).json({ error: "Description cannot be empty" });
            }
            issue.description = String(description).trim();
        }
        if (status !== undefined) {
            if (!["open", "closed"].includes(status)) {
                return res.status(400).json({ error: "Status must be 'open' or 'closed'" });
            }
            issue.status = status;
        }

        await issue.save();

        const io = req.app.get("io");
        if (io) {
            io.to(`repo:${issue.repository}`).emit("issueUpdated", issue);
        }

        return res.json({ message: "Issue updated", issue });
    } catch (err) {
        console.error("Error during issue update:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function deleteIssueById(req, res) {
    const { id } = req.params;

    try {
        const issue = await Issue.findById(id);
        if (!issue) {
            return res.status(404).json({ error: "Issue not found!" });
        }

        const repository = await Repository.findById(issue.repository);
        const isRepoOwner = repository && repository.owner.toString() === req.user?.id;
        const isIssueAuthor = issue.author && issue.author.toString() === req.user?.id;

        if (!isRepoOwner && !isIssueAuthor) {
            return res.status(403).json({ error: "Forbidden: only the repository owner or issue author can delete this issue" });
        }

        await Issue.findByIdAndDelete(id);
        await Repository.findByIdAndUpdate(issue.repository, { $pull: { issues: issue._id } });

        return res.json({ message: "Issue deleted" });
    } catch (err) {
        console.error("Error during issue deletion:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function getAllIssues(req, res) {
    const { id } = req.params;

    try {
        if (id) {
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ error: "Invalid repository ID" });
            }
            const repository = await Repository.findById(id);
            if (!repository) {
                return res.status(404).json({ error: "Repository not found!" });
            }
            if (!canReadRepository(repository, req.user?.id)) {
                return res.status(403).json({ error: "Forbidden: private repository" });
            }
            const issues = await Issue.find({ repository: id })
                .populate("author", "username")
                .sort({ createdAt: -1 });
            return res.status(200).json(issues);
        }

        // Fallback for GET /issue/all: issues on public repos or repos owned by req.user
        const repoFilter = req.user?.id
            ? { $or: [{ visibility: { $ne: false } }, { owner: req.user.id }] }
            : { visibility: { $ne: false } };
        const visibleRepos = await Repository.find(repoFilter).select("_id");
        const repoIds = visibleRepos.map((r) => r._id);

        const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
        if (!hasPagination) {
            const issues = await Issue.find({ repository: { $in: repoIds } })
                .populate("repository", "name owner")
                .populate("author", "username")
                .sort({ createdAt: -1 });
            return res.status(200).json(issues);
        }

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            Issue.find({ repository: { $in: repoIds } })
                .populate("repository", "name owner")
                .populate("author", "username")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Issue.countDocuments({ repository: { $in: repoIds } }),
        ]);

        return res.status(200).json({
            items,
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        });
    } catch (err) {
        console.error("Error during issue fetching:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function getUserIssues(req, res) {
    try {
        const userRepos = await Repository.find({ owner: req.user.id }).select("_id");
        const repoIds = userRepos.map((r) => r._id);
        const issues = await Issue.find({
            $or: [{ repository: { $in: repoIds } }, { author: req.user.id }],
        })
            .populate("repository", "name")
            .populate("author", "username")
            .sort({ createdAt: -1 });

        return res.status(200).json(issues);
    } catch (err) {
        console.error("Error fetching user issues:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function getIssueById(req, res) {
    const { id } = req.params;
    try {
        const issue = await Issue.findById(id)
            .populate("repository", "name visibility owner")
            .populate("author", "username");

        if (!issue) {
            return res.status(404).json({ error: "Issue not found!" });
        }

        if (issue.repository && !canReadRepository(issue.repository, req.user?.id)) {
            return res.status(403).json({ error: "Forbidden: private repository" });
        }

        return res.json(issue);
    } catch (err) {
        console.error("Error during fetching issue:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

module.exports = {
    createIssue,
    updateIssueById,
    deleteIssueById,
    getAllIssues,
    getUserIssues,
    getIssueById,
};
