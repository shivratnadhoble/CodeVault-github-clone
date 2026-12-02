const mongoose = require("mongoose");
const { Schema } = mongoose;

const PullRequestSchema = new Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            default: "",
            trim: true,
        },
        sourceBranch: {
            type: String,
            required: true,
            trim: true,
            default: "feature",
        },
        targetBranch: {
            type: String,
            required: true,
            trim: true,
            default: "main",
        },
        status: {
            type: String,
            enum: ["open", "closed", "merged"],
            default: "open",
        },
        repository: {
            type: Schema.Types.ObjectId,
            ref: "Repository",
            required: true,
        },
        author: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        mergedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
        },
        mergedAt: {
            type: Date,
        },
    },
    { timestamps: true }
);

const PullRequest = mongoose.model("PullRequest", PullRequestSchema);

module.exports = PullRequest;
