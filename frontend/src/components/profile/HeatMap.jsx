import React, { useMemo } from "react";
import HeatMap from "@uiw/react-heat-map";
import { useTheme } from "../../context/useTheme";

const THEME_HEATMAP_COLORS = {
    azure: {
        0: "#e2e8f0",
        1: "#bfdbfe",
        2: "#60a5fa",
        4: "#2563eb",
        6: "#1d4ed8",
    },
    frost: {
        0: "#dbeafe",
        1: "#bae6fd",
        2: "#38bdf8",
        4: "#0284c7",
        6: "#0369a1",
    },
    cobalt: {
        0: "#e2e8f0",
        1: "#c7d2fe",
        2: "#818cf8",
        4: "#1e40af",
        6: "#1e3a8a",
    },
    navy: {
        0: "#16243d",
        1: "#1e3a8a",
        2: "#2563eb",
        4: "#38bdf8",
        6: "#7dd3fc",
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

    const panelColors = THEME_HEATMAP_COLORS[theme] || THEME_HEATMAP_COLORS.azure;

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
