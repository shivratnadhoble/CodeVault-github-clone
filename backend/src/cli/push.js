const fs = require("fs").promises;
const path = require("path");
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const { getS3Client, getS3Bucket } = require("../config/aws");
const { walkFiles } = require("./commit");

async function pushRepo(baseDir = process.cwd()) {
    const repoPath = path.resolve(baseDir, ".codevault");
    const commitsPath = path.join(repoPath, "commits");

    try {
        const bucket = getS3Bucket(repoPath);
        const s3 = getS3Client();

        const entries = await fs.readdir(commitsPath, { withFileTypes: true });
        const commitDirs = entries.filter((e) => e.isDirectory()).map((e) => e.name);

        if (commitDirs.length === 0) {
            console.log("No commits to push.");
            return 0;
        }

        let uploadedCount = 0;
        for (const commitDir of commitDirs) {
            const commitPath = path.join(commitsPath, commitDir);
            const files = await walkFiles(commitPath);

            for (const relFile of files) {
                const filePath = path.join(commitPath, relFile);
                const fileContent = await fs.readFile(filePath);
                const key = `commits/${commitDir}/${relFile.replace(/\\/g, "/")}`;

                await s3.send(
                    new PutObjectCommand({
                        Bucket: bucket,
                        Key: key,
                        Body: fileContent,
                    })
                );
                uploadedCount += 1;
            }
        }

        console.log(`All commits pushed to S3 (${uploadedCount} objects).`);
        return uploadedCount;
    } catch (err) {
        console.error("Error pushing to S3:", err.message);
        throw err;
    }
}

module.exports = { pushRepo };
