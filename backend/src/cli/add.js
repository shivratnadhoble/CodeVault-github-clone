const fs = require("fs").promises;
const path = require("path");
const { getRepoPaths, walkFiles } = require("./utils");

async function stageSingleFile(rootDir, stagingPath, resolvedSource) {
    const relativePath = path.relative(rootDir, resolvedSource);

    if (!relativePath || relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
        console.error("Error adding file: path must be inside the repository root");
        return false;
    }
    if (relativePath === ".codevault" || relativePath.startsWith(`.codevault${path.sep}`)) {
        console.error("Error adding file: cannot stage .codevault internals");
        return false;
    }

    const destPath = path.join(stagingPath, relativePath);
    await fs.mkdir(path.dirname(destPath), { recursive: true });
    await fs.copyFile(resolvedSource, destPath);
    console.log(`File ${relativePath} added to the staging area!`);
    return true;
}

async function addRepo(targetPaths, baseDir = process.cwd()) {
    const targets = Array.isArray(targetPaths) ? targetPaths : [targetPaths];
    if (targets.length === 0 || targets.every((t) => !t)) {
        console.error("Error adding file: file path is required");
        return false;
    }

    const { rootDir, repoPath, stagingPath } = getRepoPaths(baseDir);

    try {
        await fs.access(repoPath);
    } catch {
        console.error("Repository not initialised. Run 'cv init' first.");
        return false;
    }

    let allSucceeded = true;

    for (const target of targets) {
        if (!target) continue;
        try {
            const resolved = path.resolve(rootDir, target);
            const relToRoot = path.relative(rootDir, resolved);

            if (relToRoot.startsWith("..") || path.isAbsolute(relToRoot)) {
                console.error(`Error adding ${target}: path must be inside the repository root`);
                allSucceeded = false;
                continue;
            }

            const stat = await fs.stat(resolved);
            if (stat.isFile()) {
                const ok = await stageSingleFile(rootDir, stagingPath, resolved);
                if (!ok) allSucceeded = false;
            } else if (stat.isDirectory()) {
                const nestedFiles = await walkFiles(resolved, resolved);
                for (const relFile of nestedFiles) {
                    const ok = await stageSingleFile(
                        rootDir,
                        stagingPath,
                        path.join(resolved, relFile)
                    );
                    if (!ok) allSucceeded = false;
                }
            } else {
                allSucceeded = false;
            }
        } catch (err) {
            console.error(`Error adding ${target}:`, err.message);
            allSucceeded = false;
        }
    }

    return allSucceeded;
}

module.exports = { addRepo };
