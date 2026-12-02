const express = require("express");
const pullRequestController = require("../controllers/pullRequest.controller");
const { authMiddleware, optionalAuthMiddleware } = require("../middleware/auth.middleware");
const { validateObjectId } = require("../middleware/authorize.middleware");

const pullRequestRouter = express.Router();

/**
 * @swagger
 * /pulls/create/{id}:
 *   post:
 *     summary: Create a pull request on a repository
 *     tags: [PullRequests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       201:
 *         description: Pull request created
 */
pullRequestRouter.post("/pulls/create/:id", authMiddleware, validateObjectId("id"), pullRequestController.createPullRequest);

/**
 * @swagger
 * /pulls/user:
 *   get:
 *     summary: Get pull requests authored by or targeting the current user's repositories
 *     tags: [PullRequests]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of pull requests
 */
pullRequestRouter.get("/pulls/user", authMiddleware, pullRequestController.getUserPullRequests);

/**
 * @swagger
 * /pulls/repo/{id}:
 *   get:
 *     summary: Get pull requests for a repository
 *     tags: [PullRequests]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of pull requests
 */
pullRequestRouter.get("/pulls/repo/:id", optionalAuthMiddleware, validateObjectId("id"), pullRequestController.getRepoPullRequests);

/**
 * @swagger
 * /pulls/update/{id}:
 *   put:
 *     summary: Update or merge a pull request
 *     tags: [PullRequests]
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
 *         description: Pull request updated
 */
pullRequestRouter.put("/pulls/update/:id", authMiddleware, validateObjectId("id"), pullRequestController.updatePullRequest);

/**
 * @swagger
 * /pulls/delete/{id}:
 *   delete:
 *     summary: Delete a pull request
 *     tags: [PullRequests]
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
 *         description: Pull request deleted
 */
pullRequestRouter.delete("/pulls/delete/:id", authMiddleware, validateObjectId("id"), pullRequestController.deletePullRequest);

module.exports = pullRequestRouter;
