const express = require("express");
const userRouter = require("./user.routes");
const repoRouter = require("./repo.routes");
const issueRouter = require("./issue.routes");
const pullRequestRouter = require("./pullRequest.routes");
const codespaceRouter = require("./codespace.routes");

const mainRouter = express.Router();

mainRouter.use(userRouter);
mainRouter.use(repoRouter);
mainRouter.use(issueRouter);
mainRouter.use(pullRequestRouter);
mainRouter.use(codespaceRouter);

mainRouter.get("/", (req, res) => {
    res.send("Welcome!");
});

mainRouter.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

module.exports = mainRouter;
