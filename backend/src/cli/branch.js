const fs = require("fs").promises;
const path = require("path");
const { getRepoPaths, resolveHead } = require("./utils");
const { revertRepo } = require("./revert");

const BRANCH_NAME_REGEX = /^[a-zA-Z0-9._-]{1,64}$/;

async function branchRepo(branchName, baseDir = process.cwd()) {
    const { repoPath, refsHeadsPath } = getRepoPaths(baseDir);

    try {
        await fs.access(repoPath);
    } catch {
        console.error("Repository not initialised. Run 'init' first.");
        return null;
    }

    await fs.mkdir(refsHeadsPath, { recursive: true });
    const { branch: currentBranch, commitId } = await resolveHead(repoPath);

    if (!branchName) {
        const entries = await fs.readdir(refsHeadsPath);
        const branches = entries.sort();
        for (const b of branches) {
            console.log(`${b === currentBranch ? "*" : " "} ${b}`);
        }
        return { currentBranch, branches };
    }

    if (!BRANCH_NAME_REGEX.test(branchName) || branchName.includes("..")) {
        console.error("Invalid branch name");
        return null;
    }

    const targetRef = path.join(refsHeadsPath, branchName);
    await fs.writeFile(targetRef, commitId || "");
    console.log(`Branch '${branchName}' created at ${commitId || "initial state"}`);
    return { branch: branchName, commitId };
}

async function checkoutRepo(target, baseDir = process.cwd()) {
    if (!target || /[\\/]|\.\./.test(target)) {
        console.error("Invalid checkout target");
        return false;
    }

    const { repoPath, headPath, refsHeadsPath, commitsPath } = getRepoPaths(baseDir);
    try {
        await fs.access(repoPath);
    } catch {
        console.error("Repository not initialised. Run 'init' first.");
        return false;
    }

    // Check if target is a branch
    const branchRef = path.join(refsHeadsPath, target);
    try {
        await fs.access(branchRef);
        const commitId = (await fs.readFile(branchRef, "utf8")).trim();
        await fs.writeFile(headPath, `ref: refs/heads/${target}\n`);
        if (commitId) {
            await revertRepo(commitId, baseDir);
        }
        console.log(`Switched to branch '${target}'`);
        return true;
    } catch {
        // Not a branch; check if target is a commit ID
    }

    const commitDir = path.join(commitsPath, target);
    try {
        const stat = await fs.stat(commitDir);
        if (!stat.isDirectory()) return false;
        await fs.writeFile(headPath, `${target}\n`);
        await revertRepo(target, baseDir);
        console.log(`HEAD is now at ${target}`);
        return true;
    } catch {
        console.error(`Target '${target}' did not match any branch or commit`);
        return false;
    }
}

module.exports = { branchRepo, checkoutRepo };
