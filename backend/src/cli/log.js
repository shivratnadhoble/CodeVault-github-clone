const fs = require("fs").promises;
const path = require("path");
const { getRepoPaths, resolveHead } = require("./utils");

async function logRepo(baseDir = process.cwd()) {
    const { repoPath, commitsPath } = getRepoPaths(baseDir);

    try {
        await fs.access(repoPath);
    } catch {
        console.error("Repository not initialised. Run 'init' first.");
        return [];
    }

    const { commitId } = await resolveHead(repoPath);
    const history = [];
    const visited = new Set();
    let current = commitId;

    while (current && !visited.has(current)) {
        visited.add(current);
        try {
            const metaPath = path.join(commitsPath, current, "commit.json");
            const meta = JSON.parse(await fs.readFile(metaPath, "utf8"));
            history.push(meta);
            console.log(`commit ${meta.id} (${meta.date})\n    ${meta.message}`);
            current = meta.parent;
        } catch {
            break;
        }
    }

    if (history.length === 0) {
        console.log("No commits yet.");
    }

    return history;
}

module.exports = { logRepo };
