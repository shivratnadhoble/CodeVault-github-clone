const fs = require("fs").promises;
const path = require("path");

function getRepoPaths(baseDir = process.cwd()) {
    const rootDir = path.resolve(baseDir);
    const repoPath = path.join(rootDir, ".codevault");
    return {
        rootDir,
        repoPath,
        commitsPath: path.join(repoPath, "commits"),
        stagingPath: path.join(repoPath, "staging"),
        headPath: path.join(repoPath, "HEAD"),
        refsHeadsPath: path.join(repoPath, "refs", "heads"),
    };
}

async function walkFiles(dir, root = dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
        if (entry.name === ".codevault" || entry.name === "node_modules" || entry.name === ".git") {
            continue;
        }
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...(await walkFiles(fullPath, root)));
        } else if (entry.isFile()) {
            files.push(path.relative(root, fullPath));
        }
    }
    return files;
}

async function resolveHead(repoPath) {
    const headPath = path.join(repoPath, "HEAD");
    let raw;
    try {
        raw = (await fs.readFile(headPath, "utf8")).trim();
    } catch {
        return { branch: "main", refRelPath: "refs/heads/main", commitId: null };
    }

    if (raw.startsWith("ref: ")) {
        const refRelPath = raw.slice(5).trim();
        const branch = refRelPath.replace(/^refs\/heads\//, "");
        const refFullPath = path.resolve(repoPath, refRelPath);
        if (!refFullPath.startsWith(repoPath + path.sep)) {
            throw new Error("Invalid HEAD reference");
        }
        let commitId = null;
        try {
            const refVal = (await fs.readFile(refFullPath, "utf8")).trim();
            if (refVal) commitId = refVal;
        } catch {
            // Ref file has no commits yet
        }
        return { branch, refRelPath, commitId };
    }

    return { branch: null, refRelPath: null, commitId: raw || null };
}

async function updateHeadCommit(repoPath, commitId) {
    const { branch, refRelPath } = await resolveHead(repoPath);
    if (refRelPath) {
        const refFullPath = path.resolve(repoPath, refRelPath);
        await fs.mkdir(path.dirname(refFullPath), { recursive: true });
        await fs.writeFile(refFullPath, commitId);
        return { branch, commitId };
    }

    const headPath = path.join(repoPath, "HEAD");
    await fs.writeFile(headPath, commitId);
    return { branch: null, commitId };
}

module.exports = {
    getRepoPaths,
    walkFiles,
    resolveHead,
    updateHeadCommit,
};
