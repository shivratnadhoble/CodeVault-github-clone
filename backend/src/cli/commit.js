const fs = require("fs").promises;
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const { getRepoPaths, walkFiles, resolveHead, updateHeadCommit } = require("./utils");

async function commitRepo(message, baseDir = process.cwd()) {
    if (!message || !String(message).trim()) {
        console.error("Error committing files: commit message is required");
        return null;
    }

    const { repoPath, stagedPath, stagingPath, commitsPath } = (() => {
        const paths = getRepoPaths(baseDir);
        return { ...paths, stagedPath: paths.stagingPath };
    })();

    try {
        await fs.mkdir(stagedPath, { recursive: true });
        const stagedFiles = await walkFiles(stagedPath);

        if (stagedFiles.length === 0) {
            console.log("Nothing staged to commit.");
            return null;
        }

        const { commitId: parent } = await resolveHead(repoPath);

        const commitID = uuidv4();
        const commitDir = path.join(commitsPath, commitID);
        const commitFilesDir = path.join(commitDir, "files");
        await fs.mkdir(commitFilesDir, { recursive: true });

        for (const relFile of stagedFiles) {
            const src = path.join(stagedPath, relFile);
            const dest = path.join(commitFilesDir, relFile);
            await fs.mkdir(path.dirname(dest), { recursive: true });
            await fs.copyFile(src, dest);
        }

        const commitMetadata = {
            id: commitID,
            parent: parent || null,
            message: String(message).trim(),
            date: new Date().toISOString(),
            files: stagedFiles.map((f) => f.replace(/\\/g, "/")),
        };

        await fs.writeFile(
            path.join(commitDir, "commit.json"),
            JSON.stringify(commitMetadata, null, 2)
        );
        await updateHeadCommit(repoPath, commitID);

        await fs.rm(stagingPath, { recursive: true, force: true });
        await fs.mkdir(stagingPath, { recursive: true });

        console.log(`Commit ${commitID} created with message: ${commitMetadata.message}`);
        return commitMetadata;
    } catch (err) {
        console.error("Error committing files:", err.message);
        return null;
    }
}

module.exports = { commitRepo, walkFiles };
