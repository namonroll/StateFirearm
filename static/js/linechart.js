document.addEventListener('DOMContentLoaded', (event) => {
    d3.json("/data").then(data => {
        const traces = [];
        const buttons = [];

        const allStates = Object.keys(data);
        const numTraces = allStates.length;

        let idx = 0;
        for (const [state, records] of Object.entries(data)) {
            if (!Array.isArray(records) || records.length === 0) {
                continue;
            }

            const x = records.map(r => r.date);
            const y = records.map(r => r.total);

            traces.push({
                x: x,
                y: y,
                name: state,
                visible: state === "USA",
                mode: "lines",
                type: "scatter"
            });

            const visibilityArray = new Array(numTraces).fill(false);
            visibilityArray[idx] = true;

            buttons.push({
                method: "restyle",
                args: ["visible", visibilityArray],
                label: state
            });

            idx += 1;
        }

        const layout = {
            title: "各州槍枝販賣數量折線圖",
            updatemenus: [{
                buttons: buttons,
                direction: "down",
                showactive: true,
                x: 0,
                xanchor: "left",
                y: 1.2,
                yanchor: "top"
            }]
        };

        Plotly.newPlot("linechartGraph", traces, layout);
    });
});