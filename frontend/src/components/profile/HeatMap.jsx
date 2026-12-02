import React, { useMemo } from "react";
import HeatMap from "@uiw/react-heat-map";

const HeatMapProfile = ({ repositories = [] }) => {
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
                    panelColors={{
                        0: "#161b22",
                        1: "#0e4429",
                        2: "#006d32",
                        4: "#26a641",
                        6: "#39d353",
                    }}
                    style={{ color: "#8b949e", fontSize: "12px", width: "100%" }}
                />
            </div>
        </div>
    );
};

export default HeatMapProfile;
