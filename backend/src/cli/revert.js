const fs = require("fs").promises;
const path = require("path");
const { walkFiles } = require("./commit");

async function revertRepo(commitID, baseDir = process.cwd()) {
    if (!commitID || /[\\/]|\.\./.test(commitID)) {
        console.error("Unable to revert: invalid commit ID");
        return false;
    }

    const rootDir = path.resolve(baseDir);
    const repoPath = path.join(rootDir, ".codevault");
    const commitsPath = path.join(repoPath, "commits");
    const commitDir = path.join(commitsPath, commitID);

    try {
        const stat = await fs.stat(commitDir);
        if (!stat.isDirectory()) {
            console.error(`Unable to revert: commit ${commitID} not found`);
            return false;
        }

        // Prefer new nested `files/` layout, falling back to legacy commit root (excluding commit.json)
        const filesSubdir = path.join(commitDir, "files");
        let sourceRoot = commitDir;
        let hasFilesSubdir = false;
        try {
            const subStat = await fs.stat(filesSubdir);
            if (subStat.isDirectory()) {
                sourceRoot = filesSubdir;
                hasFilesSubdir = true;
            }
        } catch {
            // Legacy layout
        }

        const files = (await walkFiles(sourceRoot)).filter(
            (relPath) => hasFilesSubdir || relPath !== "commit.json"
        );

        for (const relPath of files) {
            const src = path.join(sourceRoot, relPath);
            const dest = path.resolve(rootDir, relPath);
            if (!dest.startsWith(rootDir + path.sep)) {
                throw new Error(`Unsafe file path in commit: ${relPath}`);
            }
            await fs.mkdir(path.dirname(dest), { recursive: true });
            await fs.copyFile(src, dest);
        }

        console.log(`Commit ${commitID} reverted successfully!`);
        return true;
    } catch (err) {
        console.error("Unable to revert:", err.message);
        return false;
    }
}

module.exports = { revertRepo };
