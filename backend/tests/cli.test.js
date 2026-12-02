const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs").promises;
const os = require("node:os");
const path = require("node:path");

const { initRepo } = require("../src/cli/init");
const { addRepo } = require("../src/cli/add");
const { commitRepo } = require("../src/cli/commit");
const { revertRepo } = require("../src/cli/revert");
const { pushRepo } = require("../src/cli/push");
const { statusRepo } = require("../src/cli/status");
const { logRepo } = require("../src/cli/log");
const { branchRepo, checkoutRepo } = require("../src/cli/branch");

test("CLI VCS lifecycle: init, add, status, commit, log, branch, checkout, revert", async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "vcs-cli-test-"));

    try {
        // 1. init
        const repoPath = await initRepo(tmpDir);
        const config = JSON.parse(await fs.readFile(path.join(repoPath, "config.json"), "utf8"));
        assert.equal(typeof config.bucket, "string");

        // 2. Create files including same basename in two directories
        await fs.mkdir(path.join(tmpDir, "src"), { recursive: true });
        await fs.mkdir(path.join(tmpDir, "docs"), { recursive: true });
        await fs.writeFile(path.join(tmpDir, "src", "index.txt"), "v1 src");
        await fs.writeFile(path.join(tmpDir, "docs", "index.txt"), "v1 docs");

        const statusBeforeAdd = await statusRepo(tmpDir);
        assert.equal(statusBeforeAdd.branch, "main");
        assert.deepEqual(statusBeforeAdd.untracked.sort(), ["docs/index.txt", "src/index.txt"]);

        assert.equal(await addRepo(".", tmpDir), true);

        const statusStaged = await statusRepo(tmpDir);
        assert.deepEqual(statusStaged.staged.sort(), ["docs/index.txt", "src/index.txt"]);

        // Reject path traversal outside repo root
        assert.equal(await addRepo("../outside.txt", tmpDir), false);

        // 3. commit on main
        const commit1 = await commitRepo("Initial commit", tmpDir);
        assert.ok(commit1);
        assert.equal(commit1.parent, null);
        assert.equal(commit1.message, "Initial commit");
        assert.deepEqual(commit1.files.sort(), ["docs/index.txt", "src/index.txt"]);

        // Staging should be empty after commit
        const remainingStaged = await fs.readdir(path.join(repoPath, "staging"));
        assert.equal(remainingStaged.length, 0);

        // Empty commit should return null
        const emptyCommit = await commitRepo("Should not commit", tmpDir);
        assert.equal(emptyCommit, null);

        // 4. Create & checkout feature branch
        const branchResult = await branchRepo("feature-ui", tmpDir);
        assert.equal(branchResult.branch, "feature-ui");
        assert.equal(await checkoutRepo("feature-ui", tmpDir), true);

        await fs.writeFile(path.join(tmpDir, "src", "index.txt"), "v2 feature");
        const statusModified = await statusRepo(tmpDir);
        assert.equal(statusModified.branch, "feature-ui");
        assert.deepEqual(statusModified.modified, ["src/index.txt"]);

        assert.equal(await addRepo("src/index.txt", tmpDir), true);
        const commit2 = await commitRepo("Feature update", tmpDir);
        assert.equal(commit2.parent, commit1.id);

        // 5. Log history walks parent chain
        const history = await logRepo(tmpDir);
        assert.equal(history.length, 2);
        assert.equal(history[0].id, commit2.id);
        assert.equal(history[1].id, commit1.id);

        // 6. Switch back to main restores v1 src
        assert.equal(await checkoutRepo("main", tmpDir), true);
        assert.equal(await fs.readFile(path.join(tmpDir, "src", "index.txt"), "utf8"), "v1 src");

        // 7. Revert explicitly to commit1
        assert.equal(await revertRepo(commit1.id, tmpDir), true);
        assert.equal(await fs.readFile(path.join(tmpDir, "src", "index.txt"), "utf8"), "v1 src");
        assert.equal(await fs.readFile(path.join(tmpDir, "docs", "index.txt"), "utf8"), "v1 docs");

        // commit.json must NOT leak into working directory
        await assert.rejects(fs.access(path.join(tmpDir, "commit.json")));

        // Reject path traversal in revert
        assert.equal(await revertRepo("../bad", tmpDir), false);
    } finally {
        await fs.rm(tmpDir, { recursive: true, force: true });
    }
});

test("pushRepo throws clear error when S3_BUCKET is not configured", async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "vcs-push-test-"));
    const prevBucket = process.env.S3_BUCKET;
    delete process.env.S3_BUCKET;

    try {
        await initRepo(tmpDir);
        await assert.rejects(pushRepo(tmpDir), /S3_BUCKET is not configured/);
    } finally {
        if (prevBucket !== undefined) process.env.S3_BUCKET = prevBucket;
        await fs.rm(tmpDir, { recursive: true, force: true });
    }
});
