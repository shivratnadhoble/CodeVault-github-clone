const fs = require("fs").promises;
const path = require("path");
const { ListObjectsV2Command, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getS3Client, getS3Bucket } = require("../config/aws");

async function streamToBuffer(body) {
    if (Buffer.isBuffer(body)) return body;
    if (typeof body.transformToByteArray === "function") {
        return Buffer.from(await body.transformToByteArray());
    }
    const chunks = [];
    for await (const chunk of body) {
        chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
}

async function pullRepo(baseDir = process.cwd()) {
    const repoPath = path.resolve(baseDir, ".codevault");

    try {
        const bucket = getS3Bucket(repoPath);
        const s3 = getS3Client();

        let continuationToken;
        let pulledCount = 0;

        do {
            const data = await s3.send(
                new ListObjectsV2Command({
                    Bucket: bucket,
                    Prefix: "commits/",
                    ContinuationToken: continuationToken,
                })
            );

            const objects = data.Contents || [];
            for (const object of objects) {
                const key = object.Key;
                if (!key || key.endsWith("/")) continue;

                const targetPath = path.resolve(repoPath, key);
                if (!targetPath.startsWith(repoPath + path.sep)) {
                    throw new Error(`Unsafe S3 object key detected: ${key}`);
                }

                await fs.mkdir(path.dirname(targetPath), { recursive: true });
                const result = await s3.send(
                    new GetObjectCommand({
                        Bucket: bucket,
                        Key: key,
                    })
                );
                const buffer = await streamToBuffer(result.Body);
                await fs.writeFile(targetPath, buffer);
                pulledCount += 1;
            }

            continuationToken = data.IsTruncated ? data.NextContinuationToken : undefined;
        } while (continuationToken);

        console.log(`All commits pulled from S3 (${pulledCount} objects).`);
        return pulledCount;
    } catch (err) {
        console.error("Unable to pull from S3:", err.message);
        throw err;
    }
}

module.exports = { pullRepo };
