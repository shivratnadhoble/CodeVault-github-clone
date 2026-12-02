const fs = require("fs");
const path = require("path");
const { S3Client } = require("@aws-sdk/client-s3");

function getS3Client() {
    const region = process.env.AWS_REGION || "us-east-1";
    return new S3Client({ region });
}

function getS3Bucket(repoPath) {
    if (process.env.S3_BUCKET && process.env.S3_BUCKET.trim()) {
        return process.env.S3_BUCKET.trim();
    }

    if (repoPath) {
        const configPath = path.join(repoPath, "config.json");
        if (fs.existsSync(configPath)) {
            try {
                const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
                if (config.bucket && String(config.bucket).trim()) {
                    return String(config.bucket).trim();
                }
            } catch {
                // Ignore malformed config.json
            }
        }
    }

    throw new Error("S3_BUCKET is not configured in environment variables or .codevault/config.json");
}

module.exports = { getS3Client, getS3Bucket };
