#!/usr/bin/env node
const { createApp } = require("./src/app");
const { startServer } = require("./src/server");
const { runCli } = require("./bin/cv");

if (require.main === module) {
    runCli();
}

module.exports = { createApp, startServer };
