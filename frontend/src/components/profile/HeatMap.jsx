import React, { useMemo } from "react";
import HeatMap from "@uiw/react-heat-map";
import { useTheme } from "../../context/useTheme";

const THEME_HEATMAP_COLORS = {
    obsidian: {
        0: "#182034",
        1: "#134e4a",
        2: "#0f766e",
        4: "#14b8a6",
        6: "#2dd4bf",
    },
    aurora: {
        0: "#142623",
        1: "#064e3b",
        2: "#047857",
        4: "#10b981",
        6: "#34d399",
    },
    sunset: {
        0: "#251d30",
        1: "#78350f",
        2: "#b45309",
        4: "#f59e0b",
        6: "#fbbf24",
    },
    daylight: {
        0: "#e2e8f0",
        1: "#bae6fd",
        2: "#38bdf8",
        4: "#0284c7",
        6: "#0369a1",
    },
};

const HeatMapProfile = ({ repositories = [] }) => {
    const { theme } = useTheme();
    const { startDate, activityData, totalContributions } = useMemo(() => {
        const today = new Date();
        const sixMonthsAgo = new Date(today);
        sixMonthsAgo.setMonth(today.getMonth() - 5);

        const countsByDate = new Map();
        for (const repo of repositories) {
            if (repo.createdAt) {
                const key = new Date(repo.createdAt).toISOString().split("T")[0];
                countsByDate.set(key, (countsByDate.get(key) || 0) + 1);
            }
            if (repo.updatedAt) {
                const key = new Date(repo.updatedAt).toISOString().split("T")[0];
                countsByDate.set(key, (countsByDate.get(key) || 0) + 1);
            }
        }

        const data = [];
        let total = 0;
        const cursor = new Date(sixMonthsAgo);
        while (cursor <= today) {
            const dateStr = cursor.toISOString().split("T")[0];
            const count = countsByDate.get(dateStr) || 0;
            total += count;
            data.push({ date: dateStr, count });
            cursor.setDate(cursor.getDate() + 1);
        }

        return {
            startDate: sixMonthsAgo.toISOString().split("T")[0],
            activityData: data,
            totalContributions: total,
        };
    }, [repositories]);

    const panelColors = THEME_HEATMAP_COLORS[theme] || THEME_HEATMAP_COLORS.obsidian;

    return (
        <div className="cv-surface-card" style={{ overflowX: "auto" }}>
            <h4 style={{ color: "var(--text-secondary)", margin: "0 0 15px 0", fontWeight: "500", fontSize: "var(--text-base)" }}>
                {totalContributions} {totalContributions === 1 ? "contribution" : "contributions"} in the last half year
            </h4>
            <div style={{ minWidth: "560px" }}>
                <HeatMap
                    value={activityData}
                    weekLabels={["", "Mon", "", "Wed", "", "Fri", ""]}
                    startDate={new Date(startDate)}
                    rectSize={14}
                    space={4}
                    rectProps={{ rx: 2 }}
                    panelColors={panelColors}
                    style={{ color: "var(--text-muted)", fontSize: "12px", width: "100%" }}
                />
            </div>
        </div>
    );
};

export default HeatMapProfile;
