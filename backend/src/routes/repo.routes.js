const express = require("express");
const repoController = require("../controllers/repo.controller");
const { authMiddleware, optionalAuthMiddleware } = require("../middleware/auth.middleware");
const { authorizeRepoOwner, validateObjectId } = require("../middleware/authorize.middleware");

const repoRouter = express.Router();

/**
 * @swagger
 * /repo/create:
 *   post:
 *     summary: Create a new repository
 *     tags: [Repositories]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RepositoryInput'
 *     responses:
 *       201:
 *         description: Repository created
 */
repoRouter.post("/repo/create", authMiddleware, repoController.createRepository);

/**
 * @swagger
 * /repo/all:
 *   get:
 *     summary: Get all public repositories (plus owned private repositories if authenticated)
 *     tags: [Repositories]
 *     responses:
 *       200:
 *         description: List of repositories
 */
repoRouter.get("/repo/all", optionalAuthMiddleware, repoController.getAllRepositories);

/**
 * @swagger
 * /repo/name/{name}:
 *   get:
 *     summary: Fetch repositories by exact name
 *     tags: [Repositories]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Matching repositories
 */
repoRouter.get("/repo/name/:name", optionalAuthMiddleware, repoController.fetchRepositoryByName);

/**
 * @swagger
 * /repo/user/{userID}:
 *   get:
 *     summary: Fetch repositories belonging to a user
 *     tags: [Repositories]
 *     parameters:
 *       - in: path
 *         name: userID
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User repositories
 */
repoRouter.get("/repo/user/:userID", optionalAuthMiddleware, repoController.fetchRepositoriesForCurrentUser);

/**
 * @swagger
 * /repo/{id}:
 *   get:
 *     summary: Fetch a repository by ID
 *     tags: [Repositories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Repository details
 */
repoRouter.get("/repo/:id", optionalAuthMiddleware, validateObjectId("id"), repoController.fetchRepositoryById);

/**
 * @swagger
 * /repo/update/{id}:
 *   put:
 *     summary: Update a repository (owner only)
 *     tags: [Repositories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Repository updated
 */
repoRouter.put("/repo/update/:id", authMiddleware, authorizeRepoOwner, repoController.updateRepositoryById);

/**
 * @swagger
 * /repo/delete/{id}:
 *   delete:
 *     summary: Delete a repository (owner only)
 *     tags: [Repositories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Repository deleted
 */
repoRouter.delete("/repo/delete/:id", authMiddleware, authorizeRepoOwner, repoController.deleteRepositoryById);

/**
 * @swagger
 * /repo/toggle/{id}:
 *   patch:
 *     summary: Toggle repository visibility (owner only)
 *     tags: [Repositories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Visibility toggled
 */
repoRouter.patch("/repo/toggle/:id", authMiddleware, authorizeRepoOwner, repoController.toggleVisibilityById);

module.exports = repoRouter;
