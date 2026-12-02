const express = require("express");
const userController = require("../controllers/user.controller");
const { authMiddleware, optionalAuthMiddleware } = require("../middleware/auth.middleware");

const userRouter = express.Router();

/**
 * @swagger
 * /allUsers:
 *   get:
 *     summary: Get all users (public fields only)
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: List of all users
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/User'
 */
userRouter.get("/allUsers", userController.getAllUsers);

/**
 * @swagger
 * /signup:
 *   post:
 *     summary: Register a new user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - email
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       201:
 *         description: User registered successfully
 */
userRouter.post("/signup", userController.signup);

/**
 * @swagger
 * /login:
 *   post:
 *     summary: Login user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 */
userRouter.post("/login", userController.login);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Exchange a valid refresh token for a new access/refresh token pair
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: Token refreshed
 */
userRouter.post("/auth/refresh", userController.refreshAccessToken);

/**
 * @swagger
 * /userProfile:
 *   get:
 *     summary: Get user profile
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User profile data
 */
userRouter.get("/userProfile", optionalAuthMiddleware, userController.getUserProfile);

/**
 * @swagger
 * /updateProfile:
 *   put:
 *     summary: Update authenticated user's profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
userRouter.put("/updateProfile", authMiddleware, userController.updateUserProfile);

/**
 * @swagger
 * /deleteProfile:
 *   delete:
 *     summary: Delete authenticated user's profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile deleted successfully
 */
userRouter.delete("/deleteProfile", authMiddleware, userController.deleteUserProfile);

/**
 * @swagger
 * /user/follow/{id}:
 *   post:
 *     summary: Follow or unfollow a user
 *     tags: [Users]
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
 *         description: Follow status toggled
 */
userRouter.post("/user/follow/:id", authMiddleware, userController.toggleFollowUser);

/**
 * @swagger
 * /repo/star/{id}:
 *   post:
 *     summary: Star or unstar a repository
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
 *         description: Star status toggled
 */
userRouter.post("/repo/star/:id", authMiddleware, userController.toggleStarRepo);

module.exports = userRouter;
