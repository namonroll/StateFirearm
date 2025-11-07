fetch('/mortality_by_sales_level')
  .then(res => res.json())
  .then(data => {
    const levels = ["Low", "Medium", "High"];
    const boxData = [];

    levels.forEach(level => {
      const filteredY = data.y.filter((_, i) => data.x[i] === level);
      const filteredStates = data.state.filter((_, i) => data.x[i] === level);

      boxData.push({
        y: filteredY,
        type: 'box',
        name: level,
        boxpoints: 'all',
        jitter: 0.4,
        pointpos: -1.8,
        text: filteredStates,
        marker: {
          color: {
            "Low": "#74c476",
            "Medium": "#fd8d3c",
            "High": "#e31a1c"
          }[level]
        }
      });
    });

    const layout = {
      title: "槍枝販售數量等級對因槍死亡率箱形圖",
      yaxis: {
        title: "Firearm Mortality Rate (per 100,000 people)",
      },
      boxmode: "group",
      width: 1000,
      height: 800
    };

    Plotly.newPlot("boxplotGraph", boxData, layout);
  });
