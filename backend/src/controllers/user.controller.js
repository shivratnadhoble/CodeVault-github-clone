const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/user.model");
const Repository = require("../models/repo.model");
const Issue = require("../models/issue.model");
const PullRequest = require("../models/pullRequest.model");
const Codespace = require("../models/codespace.model");

function issueTokens(userId) {
    const id = userId.toString();
    const token = jwt.sign({ id, tokenType: "access" }, process.env.JWT_SECRET_KEY, {
        expiresIn: "1h",
    });
    const refreshToken = jwt.sign({ id, tokenType: "refresh" }, process.env.JWT_SECRET_KEY, {
        expiresIn: "7d",
    });
    return { token, refreshToken };
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;

const validateInput = (username, email, password) => {
    if (!emailRegex.test(email)) {
        return "Invalid email format";
    }
    if (!usernameRegex.test(username)) {
        return "Username must be 3-20 characters and contain only letters, numbers, and underscores";
    }
    if (typeof password !== "string" || password.length < 8) {
        return "Password must be at least 8 characters";
    }
    return null;
};

async function signup(req, res) {
    const { username, password, email } = req.body;

    if (!username || !password || !email) {
        return res.status(400).json({ message: "All fields are required" });
    }

    const trimmedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    const validationError = validateInput(trimmedUsername, normalizedEmail, password);
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    try {
        const existingUser = await User.findOne({ username: trimmedUsername });
        if (existingUser) {
            return res.status(409).json({ message: "Username already taken!" });
        }

        const existingEmail = await User.findOne({ email: normalizedEmail });
        if (existingEmail) {
            return res.status(409).json({ message: "Email already registered!" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({
            username: trimmedUsername,
            email: normalizedEmail,
            password: hashedPassword,
            repositories: [],
            followedUsers: [],
            followers: [],
            starRepos: [],
        });

        const result = await newUser.save();
        const { token, refreshToken } = issueTokens(result._id);

        return res.status(201).json({
            token,
            refreshToken,
            userId: result._id,
            username: result.username,
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: "Username or email already exists" });
        }
        console.error("Error during signup:", err.message);
        return res.status(500).json({ message: "Server error during signup" });
    }
}

async function login(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: "Email/Username and password are required" });
    }

    try {
        const identifier = String(email).trim();
        const user = await User.findOne({
            $or: [{ email: identifier.toLowerCase() }, { username: identifier }],
        });

        if (!user || !user.password) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const { token, refreshToken } = issueTokens(user._id);
        return res.json({
            token,
            refreshToken,
            userId: user._id,
            username: user.username,
        });
    } catch (err) {
        console.error("Error during login:", err.message);
        return res.status(500).json({ message: "Server error during login" });
    }
}

async function refreshAccessToken(req, res) {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        return res.status(400).json({ message: "Refresh token is required" });
    }

    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET_KEY);
        if (decoded.tokenType !== "refresh" || !decoded.id) {
            return res.status(401).json({ message: "Invalid refresh token" });
        }

        const user = await User.findById(decoded.id).select("_id username");
        if (!user) {
            return res.status(401).json({ message: "User no longer exists" });
        }

        const tokens = issueTokens(user._id);
        return res.json({
            token: tokens.token,
            refreshToken: tokens.refreshToken,
            userId: user._id,
            username: user.username,
        });
    } catch {
        return res.status(401).json({ message: "Refresh token expired or invalid" });
    }
}

async function getAllUsers(req, res) {
    try {
        const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
        if (!hasPagination) {
            const users = await User.find({}).select("-password -email");
            return res.json(users);
        }

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            User.find({}).select("-password -email").skip(skip).limit(limit),
            User.countDocuments({}),
        ]);

        return res.json({
            items,
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        });
    } catch (err) {
        console.error("Error during fetching users:", err.message);
        return res.status(500).json({ message: "Server error!" });
    }
}

async function getUserProfile(req, res) {
    const currentID = req.query.userId || req.params.id || req.user?.id;
    if (!currentID || !mongoose.Types.ObjectId.isValid(currentID)) {
        return res.status(400).json({ message: "Valid userId is required" });
    }

    try {
        const isSelf = req.user && req.user.id === currentID.toString();
        const projection = isSelf ? "-password" : "-password -email";

        const user = await User.findById(currentID)
            .select(projection)
            .populate({
                path: "starRepos",
                match: isSelf ? {} : { visibility: { $ne: false } },
                select: "name description visibility owner createdAt",
                populate: { path: "owner", select: "username" },
            });

        if (!user) {
            return res.status(404).json({ message: "User not found!" });
        }
        return res.json(user);
    } catch (err) {
        console.error("Error during fetching profile:", err.message);
        return res.status(500).json({ message: "Server error!" });
    }
}

async function updateUserProfile(req, res) {
    const requestedID = req.query.userId || req.params.id;
    if (requestedID && requestedID !== req.user.id) {
        return res.status(403).json({ message: "Forbidden: cannot modify another user's profile" });
    }

    const currentID = req.user.id;
    const { email, password, username } = req.body;

    try {
        const updateFields = {};

        if (username !== undefined) {
            const trimmedUsername = String(username).trim();
            if (!usernameRegex.test(trimmedUsername)) {
                return res.status(400).json({
                    message: "Username must be 3-20 characters and contain only letters, numbers, and underscores",
                });
            }
            updateFields.username = trimmedUsername;
        }

        if (email !== undefined) {
            const normalizedEmail = String(email).trim().toLowerCase();
            if (!emailRegex.test(normalizedEmail)) {
                return res.status(400).json({ message: "Invalid email format" });
            }
            updateFields.email = normalizedEmail;
        }

        if (password !== undefined && password !== "") {
            if (typeof password !== "string" || password.length < 8) {
                return res.status(400).json({ message: "Password must be at least 8 characters" });
            }
            const salt = await bcrypt.genSalt(10);
            updateFields.password = await bcrypt.hash(password, salt);
        }

        if (Object.keys(updateFields).length === 0) {
            return res.status(400).json({ message: "No valid fields provided for update" });
        }

        const user = await User.findByIdAndUpdate(
            currentID,
            { $set: updateFields },
            { new: true, runValidators: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({ message: "User not found!" });
        }
        return res.json(user);
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: "Username or email already in use" });
        }
        console.error("Error during update:", err.message);
        return res.status(500).json({ message: "Server error!" });
    }
}

async function deleteUserProfile(req, res) {
    const requestedID = req.query.userId || req.params.id;
    if (requestedID && requestedID !== req.user.id) {
        return res.status(403).json({ message: "Forbidden: cannot delete another user's profile" });
    }

    const currentID = req.user.id;

    try {
        const user = await User.findByIdAndDelete(currentID);
        if (!user) {
            return res.status(404).json({ message: "User not found!" });
        }

        // Clean up owned repositories and their issues
        const ownedRepos = await Repository.find({ owner: currentID }).select("_id");
        const repoIds = ownedRepos.map((r) => r._id);
        if (repoIds.length > 0) {
            await Promise.all([
                Issue.deleteMany({ repository: { $in: repoIds } }),
                PullRequest.deleteMany({ repository: { $in: repoIds } }),
                Repository.deleteMany({ _id: { $in: repoIds } }),
                User.updateMany(
                    { starRepos: { $in: repoIds } },
                    { $pull: { starRepos: { $in: repoIds } } }
                ),
            ]);
        }

        await Promise.all([
            PullRequest.deleteMany({ author: currentID }),
            Codespace.deleteMany({ owner: currentID }),
            User.updateMany(
                { $or: [{ followedUsers: currentID }, { followers: currentID }] },
                { $pull: { followedUsers: currentID, followers: currentID } }
            ),
        ]);

        return res.json({ message: "User profile deleted!" });
    } catch (err) {
        console.error("Error during deletion:", err.message);
        return res.status(500).json({ message: "Server error!" });
    }
}

async function toggleFollowUser(req, res) {
    const targetUserId = req.params.id;
    const currentUserId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
        return res.status(400).json({ message: "Invalid target user ID" });
    }
    if (targetUserId === currentUserId) {
        return res.status(400).json({ message: "You cannot follow yourself" });
    }

    try {
        const [currentUser, targetUser] = await Promise.all([
            User.findById(currentUserId),
            User.findById(targetUserId),
        ]);

        if (!currentUser || !targetUser) {
            return res.status(404).json({ message: "User not found!" });
        }

        const isFollowing = currentUser.followedUsers.some(
            (id) => id.toString() === targetUserId
        );

        if (isFollowing) {
            currentUser.followedUsers.pull(targetUserId);
            targetUser.followers.pull(currentUserId);
        } else {
            currentUser.followedUsers.addToSet(targetUserId);
            targetUser.followers.addToSet(currentUserId);
        }

        await Promise.all([currentUser.save(), targetUser.save()]);

        return res.json({
            following: !isFollowing,
            followersCount: targetUser.followers.length,
            followingCount: currentUser.followedUsers.length,
        });
    } catch (err) {
        console.error("Error toggling follow:", err.message);
        return res.status(500).json({ message: "Server error!" });
    }
}

async function toggleStarRepo(req, res) {
    const repoId = req.params.id;
    const currentUserId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(repoId)) {
        return res.status(400).json({ message: "Invalid repository ID" });
    }

    try {
        const [user, repo] = await Promise.all([
            User.findById(currentUserId),
            Repository.findById(repoId),
        ]);

        if (!user || !repo) {
            return res.status(404).json({ message: "User or repository not found!" });
        }

        if (repo.visibility === false && repo.owner.toString() !== currentUserId) {
            return res.status(403).json({ message: "Forbidden: private repository" });
        }

        const isStarred = user.starRepos.some((id) => id.toString() === repoId);
        if (isStarred) {
            user.starRepos.pull(repoId);
        } else {
            user.starRepos.addToSet(repoId);
        }

        await user.save();

        return res.json({
            starred: !isStarred,
            starRepos: user.starRepos,
        });
    } catch (err) {
        console.error("Error toggling star:", err.message);
        return res.status(500).json({ message: "Server error!" });
    }
}

module.exports = {
    getAllUsers,
    signup,
    login,
    refreshAccessToken,
    getUserProfile,
    updateUserProfile,
    deleteUserProfile,
    toggleFollowUser,
    toggleStarRepo,
};
