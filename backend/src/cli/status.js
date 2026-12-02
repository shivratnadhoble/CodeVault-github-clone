const fs = require("fs").promises;
const path = require("path");
const { getRepoPaths, walkFiles, resolveHead } = require("./utils");

async function statusRepo(baseDir = process.cwd()) {
    const { rootDir, repoPath, stagingPath, commitsPath } = getRepoPaths(baseDir);

    try {
        await fs.access(repoPath);
    } catch {
        console.error("Repository not initialised. Run 'init' first.");
        return null;
    }

    const { branch, commitId } = await resolveHead(repoPath);
    await fs.mkdir(stagingPath, { recursive: true });
    const staged = (await walkFiles(stagingPath)).map((f) => f.replace(/\\/g, "/"));
    const workingFiles = (await walkFiles(rootDir)).map((f) => f.replace(/\\/g, "/"));

    const committedFilesMap = new Map();
    if (commitId) {
        const filesRoot = path.join(commitsPath, commitId, "files");
        try {
            const committedFiles = await walkFiles(filesRoot);
            for (const f of committedFiles) {
                const buf = await fs.readFile(path.join(filesRoot, f));
                committedFilesMap.set(f.replace(/\\/g, "/"), buf);
            }
        } catch {
            // Legacy commit or missing files directory
        }
    }

    const stagedSet = new Set(staged);
    const modified = [];
    const untracked = [];

    for (const rel of workingFiles) {
        if (committedFilesMap.has(rel)) {
            const currentBuf = await fs.readFile(path.join(rootDir, rel));
            if (!currentBuf.equals(committedFilesMap.get(rel)) && !stagedSet.has(rel)) {
                modified.push(rel);
            }
        } else if (!stagedSet.has(rel)) {
            untracked.push(rel);
        }
    }

    console.log(branch ? `On branch ${branch}` : `HEAD detached at ${commitId || "none"}`);
    console.log(`Staged files (${staged.length}):`, staged.join(", ") || "none");
    console.log(`Modified files (${modified.length}):`, modified.join(", ") || "none");
    console.log(`Untracked files (${untracked.length}):`, untracked.join(", ") || "none");

    return { branch, headCommitId: commitId, staged, modified, untracked };
}

module.exports = { statusRepo };
