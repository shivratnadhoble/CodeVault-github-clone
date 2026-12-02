#!/usr/bin/env node
const dotenv = require("dotenv");
const yargs = require("yargs");
const { hideBin } = require("yargs/helpers");

const { startServer } = require("../src/server");
const { initRepo } = require("../src/cli/init");
const { addRepo } = require("../src/cli/add");
const { commitRepo } = require("../src/cli/commit");
const { pushRepo } = require("../src/cli/push");
const { pullRepo } = require("../src/cli/pull");
const { revertRepo } = require("../src/cli/revert");
const { statusRepo } = require("../src/cli/status");
const { logRepo } = require("../src/cli/log");
const { branchRepo, checkoutRepo } = require("../src/cli/branch");

dotenv.config();

function runCli(argv = hideBin(process.argv)) {
    return yargs(argv)
        .scriptName("cv")
        .command("start", "Starts a new server", {}, startServer)
        .command("init", "Initialise a new repository", {}, () => initRepo())
        .command(
            "add <files..>",
            "Add file(s) or '.' to the staging area",
            (y) => {
                y.positional("files", {
                    describe: "File(s) or directory (e.g. '.') to stage",
                    type: "string",
                });
            },
            (args) => addRepo(args.files)
        )
        .command(
            "commit [message]",
            "Commit the staged files",
            (y) => {
                y.positional("message", {
                    describe: "Commit message",
                    type: "string",
                }).option("m", {
                    alias: "message",
                    type: "string",
                    describe: "Commit message (Git style)",
                });
            },
            (args) => commitRepo(args.m || args.message)
        )
        .command("push", "Push commits to S3", {}, () => pushRepo())
        .command("pull", "Pull commits from S3", {}, () => pullRepo())
        .command(
            "revert <commitID>",
            "Revert to a specific commit",
            (y) => {
                y.positional("commitID", {
                    describe: "Commit ID to revert to",
                    type: "string",
                });
            },
            (args) => revertRepo(args.commitID)
        )
        .command(["status", "st"], "Show working tree and staging status", {}, () => statusRepo())
        .command("log", "Show commit history", {}, () => logRepo())
        .command(
            "branch [name]",
            "List or create branches",
            (y) => {
                y.positional("name", {
                    describe: "Optional branch name to create",
                    type: "string",
                });
            },
            (args) => branchRepo(args.name)
        )
        .command(
            "checkout <target>",
            "Switch branches or restore a commit",
            (y) => {
                y.positional("target", {
                    describe: "Branch name or commit ID",
                    type: "string",
                }).option("b", {
                    type: "boolean",
                    default: false,
                    describe: "Create branch and switch to it",
                });
            },
            async (args) => {
                if (args.b) {
                    const created = await branchRepo(args.target);
                    if (!created) return;
                }
                await checkoutRepo(args.target);
            }
        )
        .demandCommand(1, "You need at least one command")
        .strict()
        .help()
        .argv;
}

if (require.main === module) {
    runCli();
}

module.exports = { runCli };
