const express = require("express");
const issueController = require("../controllers/issue.controller");
const { authMiddleware, optionalAuthMiddleware } = require("../middleware/auth.middleware");
const { validateObjectId } = require("../middleware/authorize.middleware");

const issueRouter = express.Router();

/**
 * @swagger
 * /issue/create/{id}:
 *   post:
 *     summary: Create an issue for a repository
 *     tags: [Issues]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Repository ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/IssueInput'
 *     responses:
 *       201:
 *         description: Issue created
 */
issueRouter.post("/issue/create/:id", authMiddleware, validateObjectId("id"), issueController.createIssue);
issueRouter.post("/issue/create", authMiddleware, issueController.createIssue);

/**
 * @swagger
 * /issue/user:
 *   get:
 *     summary: Get issues belonging to authenticated user's repositories or authored by them
 *     tags: [Issues]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of user issues
 */
issueRouter.get("/issue/user", authMiddleware, issueController.getUserIssues);

/**
 * @swagger
 * /issue/all/{id}:
 *   get:
 *     summary: Get all issues for a repository
 *     tags: [Issues]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of issues
 */
issueRouter.get("/issue/all", optionalAuthMiddleware, issueController.getAllIssues);
issueRouter.get("/issue/all/:id", optionalAuthMiddleware, validateObjectId("id"), issueController.getAllIssues);

/**
 * @swagger
 * /issue/{id}:
 *   get:
 *     summary: Get issue by ID
 *     tags: [Issues]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Issue details
 */
issueRouter.get("/issue/:id", optionalAuthMiddleware, validateObjectId("id"), issueController.getIssueById);

/**
 * @swagger
 * /issue/update/{id}:
 *   put:
 *     summary: Update an issue by ID
 *     tags: [Issues]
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
 *         description: Issue updated
 */
issueRouter.put("/issue/update/:id", authMiddleware, validateObjectId("id"), issueController.updateIssueById);

/**
 * @swagger
 * /issue/delete/{id}:
 *   delete:
 *     summary: Delete an issue by ID
 *     tags: [Issues]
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
 *         description: Issue deleted
 */
issueRouter.delete("/issue/delete/:id", authMiddleware, validateObjectId("id"), issueController.deleteIssueById);

module.exports = issueRouter;
