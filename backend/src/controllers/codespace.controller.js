const Codespace = require("../models/codespace.model");

async function listCodespaces(req, res) {
    try {
        const codespaces = await Codespace.find({ owner: req.user.id }).sort({ createdAt: -1 });
        return res.json(codespaces);
    } catch (err) {
        console.error("Error fetching codespaces:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function createCodespace(req, res) {
    const { name, branch, machine } = req.body;
    if (!name || !String(name).trim()) {
        return res.status(400).json({ error: "Repository name is required" });
    }

    const validMachines = ["2-core", "4-core", "8-core", "16-core"];
    if (machine && !validMachines.includes(machine)) {
        return res.status(400).json({ error: "Invalid machine type" });
    }

    try {
        const codespace = new Codespace({
            name: String(name).trim(),
            branch: branch ? String(branch).trim() : "main",
            machine: machine || "2-core",
            status: "Active",
            owner: req.user.id,
            lastUsed: new Date(),
        });
        await codespace.save();
        return res.status(201).json(codespace);
    } catch (err) {
        console.error("Error creating codespace:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function toggleCodespaceStatus(req, res) {
    try {
        const codespace = await Codespace.findById(req.params.id);
        if (!codespace) {
            return res.status(404).json({ error: "Codespace not found!" });
        }
        if (codespace.owner.toString() !== req.user.id) {
            return res.status(403).json({ error: "Forbidden: you do not own this codespace" });
        }

        codespace.status = codespace.status === "Active" ? "Stopped" : "Active";
        codespace.lastUsed = new Date();
        await codespace.save();
        return res.json(codespace);
    } catch (err) {
        console.error("Error toggling codespace:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

async function deleteCodespace(req, res) {
    try {
        const codespace = await Codespace.findById(req.params.id);
        if (!codespace) {
            return res.status(404).json({ error: "Codespace not found!" });
        }
        if (codespace.owner.toString() !== req.user.id) {
            return res.status(403).json({ error: "Forbidden: you do not own this codespace" });
        }

        await Codespace.findByIdAndDelete(req.params.id);
        return res.json({ message: "Codespace deleted" });
    } catch (err) {
        console.error("Error deleting codespace:", err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

module.exports = {
    listCodespaces,
    createCodespace,
    toggleCodespaceStatus,
    deleteCodespace,
};
