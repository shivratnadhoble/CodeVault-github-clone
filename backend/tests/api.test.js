const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

process.env.JWT_SECRET_KEY = process.env.JWT_SECRET_KEY || "test-secret-key-for-unit-tests";

const { createApp } = require("../src/app");
const Repository = require("../src/models/repo.model");
const Issue = require("../src/models/issue.model");
const PullRequest = require("../src/models/pullRequest.model");
const User = require("../src/models/user.model");

function startTestServer() {
    const { app } = createApp();
    return new Promise((resolve) => {
        const server = http.createServer(app);
        server.listen(0, "127.0.0.1", () => {
            const addr = server.address();
            resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
        });
    });
}

test("API health, auth guard, refresh tokens, IDOR protection, PR/Codespace auth, and pagination", async (t) => {
    const { server, baseUrl } = await startTestServer();
    t.after(() => server.close());

    const userA = new mongoose.Types.ObjectId().toString();
    const userB = new mongoose.Types.ObjectId().toString();
    const repoId = new mongoose.Types.ObjectId().toString();
    const prId = new mongoose.Types.ObjectId().toString();

    const tokenA = jwt.sign({ id: userA, tokenType: "access" }, process.env.JWT_SECRET_KEY, { expiresIn: "1h" });
    const tokenB = jwt.sign({ id: userB, tokenType: "access" }, process.env.JWT_SECRET_KEY, { expiresIn: "1h" });
    const refreshA = jwt.sign({ id: userA, tokenType: "refresh" }, process.env.JWT_SECRET_KEY, { expiresIn: "7d" });

    // 1. Health endpoint
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, "ok");

    // 2. Refresh token cannot be used directly on API routes
    const refreshAsBearer = await fetch(`${baseUrl}/codespaces`, {
        headers: { Authorization: `Bearer ${refreshA}` },
    });
    assert.equal(refreshAsBearer.status, 401);

    // 3. Refresh token exchanges cleanly via POST /auth/refresh
    const origUserFindById = User.findById;
    User.findById = () => ({
        select: async () => ({ _id: userA, username: "alice" }),
    });
    try {
        const refreshRes = await fetch(`${baseUrl}/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refreshToken: refreshA }),
        });
        assert.equal(refreshRes.status, 200);
        const refreshed = await refreshRes.json();
        assert.ok(refreshed.token);
        assert.ok(refreshed.refreshToken);
    } finally {
        User.findById = origUserFindById;
    }

    // 4. Protected routes reject missing token
    const unauthCreate = await fetch(`${baseUrl}/repo/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "my-repo" }),
    });
    assert.equal(unauthCreate.status, 401);

    const unauthIssue = await fetch(`${baseUrl}/issue/create/${repoId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Bug", description: "Details" }),
    });
    assert.equal(unauthIssue.status, 401);

    const unauthCodespaces = await fetch(`${baseUrl}/codespaces`);
    assert.equal(unauthCodespaces.status, 401);

    const unauthPr = await fetch(`${baseUrl}/pulls/create/${repoId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Fix", sourceBranch: "fix", targetBranch: "main" }),
    });
    assert.equal(unauthPr.status, 401);

    // 5. Invalid ObjectId returns 400
    const badRepoId = await fetch(`${baseUrl}/repo/not-an-object-id`);
    assert.equal(badRepoId.status, 400);

    const badUserId = await fetch(`${baseUrl}/userProfile?userId=bad-id`);
    assert.equal(badUserId.status, 400);

    // 6. IDOR prevention on updateProfile & deleteProfile
    const idorUpdate = await fetch(`${baseUrl}/updateProfile?userId=${userB}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ username: "hijacked" }),
    });
    assert.equal(idorUpdate.status, 403);

    const idorDelete = await fetch(`${baseUrl}/deleteProfile?userId=${userB}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(idorDelete.status, 403);

    // 7. Ownership authorization on repo update/delete/toggle & PR merge
    const origRepoFindById = Repository.findById;
    const origPrFindById = PullRequest.findById;

    Repository.findById = async () => ({
        _id: repoId,
        name: "secret-repo",
        visibility: false,
        owner: new mongoose.Types.ObjectId(userA),
    });

    PullRequest.findById = async () => ({
        _id: prId,
        repository: new mongoose.Types.ObjectId(repoId),
        author: new mongoose.Types.ObjectId(userB),
        status: "open",
    });

    try {
        const toggleByB = await fetch(`${baseUrl}/repo/toggle/${repoId}`, {
            method: "PATCH",
            headers: { Authorization: `Bearer ${tokenB}` },
        });
        assert.equal(toggleByB.status, 403);

        const deleteByB = await fetch(`${baseUrl}/repo/delete/${repoId}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${tokenB}` },
        });
        assert.equal(deleteByB.status, 403);

        // PR author (userB) cannot merge PR — only repo owner (userA) can merge
        const mergeByAuthor = await fetch(`${baseUrl}/pulls/update/${prId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${tokenB}`,
            },
            body: JSON.stringify({ status: "merged" }),
        });
        assert.equal(mergeByAuthor.status, 403);
    } finally {
        Repository.findById = origRepoFindById;
        PullRequest.findById = origPrFindById;
    }

    // 8. Pagination response shape when ?page=1&limit=5 is passed
    const origRepoFind = Repository.find;
    const origRepoCount = Repository.countDocuments;
    Repository.find = () => ({
        populate: () => ({
            populate: () => ({
                sort: () => ({
                    skip: () => ({
                        limit: async () => [{ _id: repoId, name: "demo" }],
                    }),
                }),
            }),
        }),
    });
    Repository.countDocuments = async () => 1;

    try {
        const pagedRes = await fetch(`${baseUrl}/repo/all?page=1&limit=5`);
        assert.equal(pagedRes.status, 200);
        const pagedJson = await pagedRes.json();
        assert.equal(pagedJson.page, 1);
        assert.equal(pagedJson.limit, 5);
        assert.equal(pagedJson.total, 1);
        assert.equal(pagedJson.totalPages, 1);
        assert.equal(pagedJson.items.length, 1);
    } finally {
        Repository.find = origRepoFind;
        Repository.countDocuments = origRepoCount;
    }

    // 9. IssueSchema uses `description` (not misspelled `desciption`)
    const issueDoc = new Issue({
        title: "Test issue",
        description: "Properly spelled field",
        repository: repoId,
    });
    assert.equal(issueDoc.description, "Properly spelled field");
    await issueDoc.validate();
});
