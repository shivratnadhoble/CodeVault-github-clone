const mongoose = require("mongoose");
const { Schema } = mongoose;

const CodespaceSchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        branch: {
            type: String,
            default: "main",
            trim: true,
        },
        machine: {
            type: String,
            enum: ["2-core", "4-core", "8-core", "16-core"],
            default: "2-core",
        },
        status: {
            type: String,
            enum: ["Active", "Stopped"],
            default: "Active",
        },
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        lastUsed: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

const Codespace = mongoose.model("Codespace", CodespaceSchema);

module.exports = Codespace;
