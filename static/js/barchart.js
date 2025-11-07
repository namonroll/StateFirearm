let originalData = []; // 儲存原始順序

function unpack(rows, key) {
    return rows.map(row => row[key]);
}

function drawLineChart(data) {
    const trace1 = {
        type: "bar",
        name: "Handgun",
        x: unpack(data, "state"),
        y: unpack(data, "handgun_adjusted"),
        text: unpack(data, "handgun_adjusted"),
        marker: { color: "orange" }
    };

    const trace2 = {
        type: "bar",
        name: "Long gun",
        x: unpack(data, "state"),
        y: unpack(data, "long_gun_adjusted"),
        text: unpack(data, "long_gun_adjusted"),
        marker: { color: "blue" }
    };

    const layout = {
        margin: { t: 80, b: 300 },
        barmode: "group",
        xaxis: { tickangle: -45, title: "State" },
        yaxis: { title: "Number of guns (adjusted)" }
    };

    Plotly.newPlot("myGraph", [trace1, trace2], layout);
}

function fetchChartData() {
    fetch("/get_chart_data")
        .then(res => res.json())
        .then(data => {
            originalData = [...data.data]; // 儲存一份原始資料
            drawLineChart(originalData);
        })
        .catch(err => console.error("Failed to fetch chart data:", err));
}

function sortAndRedraw(option) {
    let sorted = [...originalData];

    if (option === "desc") {
        sorted.sort((a, b) =>
            (b.handgun_adjusted + b.long_gun_adjusted) - (a.handgun_adjusted + a.long_gun_adjusted)
        );
    } else if (option === "asc") {
        sorted.sort((a, b) =>
            (a.handgun_adjusted + a.long_gun_adjusted) - (b.handgun_adjusted + b.long_gun_adjusted)
        );
    }
    drawLineChart(sorted);
}

$(function () {
    fetchChartData();

    $("#sortOption").on("change", function () {
        const selected = $(this).val();
        sortAndRedraw(selected);
    });
});