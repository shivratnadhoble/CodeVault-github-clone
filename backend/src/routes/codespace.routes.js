const express = require("express");
const codespaceController = require("../controllers/codespace.controller");
const { authMiddleware } = require("../middleware/auth.middleware");
const { validateObjectId } = require("../middleware/authorize.middleware");

const codespaceRouter = express.Router();

/**
 * @swagger
 * /codespaces:
 *   get:
 *     summary: List codespaces owned by authenticated user
 *     tags: [Codespaces]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of codespaces
 */
codespaceRouter.get("/codespaces", authMiddleware, codespaceController.listCodespaces);

/**
 * @swagger
 * /codespaces:
 *   post:
 *     summary: Create a new codespace
 *     tags: [Codespaces]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Codespace created
 */
codespaceRouter.post("/codespaces", authMiddleware, codespaceController.createCodespace);

/**
 * @swagger
 * /codespaces/{id}/toggle:
 *   patch:
 *     summary: Toggle a codespace between Active and Stopped
 *     tags: [Codespaces]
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
 *         description: Updated codespace
 */
codespaceRouter.patch("/codespaces/:id/toggle", authMiddleware, validateObjectId("id"), codespaceController.toggleCodespaceStatus);

/**
 * @swagger
 * /codespaces/{id}:
 *   delete:
 *     summary: Delete a codespace
 *     tags: [Codespaces]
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
 *         description: Codespace deleted
 */
codespaceRouter.delete("/codespaces/:id", authMiddleware, validateObjectId("id"), codespaceController.deleteCodespace);

module.exports = codespaceRouter;
