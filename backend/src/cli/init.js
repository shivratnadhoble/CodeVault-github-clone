const fs = require("fs").promises;
const path = require("path");
const { getRepoPaths } = require("./utils");

async function initRepo(baseDir = process.cwd()) {
    const { repoPath, commitsPath, stagingPath, headPath, refsHeadsPath } = getRepoPaths(baseDir);

    try {
        await fs.mkdir(commitsPath, { recursive: true });
        await fs.mkdir(stagingPath, { recursive: true });
        await fs.mkdir(refsHeadsPath, { recursive: true });
        await fs.writeFile(
            path.join(repoPath, "config.json"),
            JSON.stringify({ bucket: process.env.S3_BUCKET || "" }, null, 2)
        );
        try {
            await fs.access(headPath);
        } catch {
            await fs.writeFile(headPath, "ref: refs/heads/main\n");
            await fs.writeFile(path.join(refsHeadsPath, "main"), "");
        }
        console.log("Repository initialised");
        return repoPath;
    } catch (err) {
        console.error("Error initialising repository", err);
        throw err;
    }
}

module.exports = { initRepo };
