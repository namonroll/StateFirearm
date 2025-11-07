document.addEventListener('DOMContentLoaded', function() {
    const stateSelect = document.getElementById('state-select');
    const showTopLongBtn = document.getElementById('show-top-long');
    const showTopHandBtn = document.getElementById('show-top-hand');
    const chartDiv = document.getElementById('chart');
    const nationalLongGunRatioSpan = document.getElementById('national-long-gun-ratio');
    const nationalHandgunRatioSpan = document = document.getElementById('national-handgun-ratio');

    let allChartData = []; // 儲存所有州的數據 (包括 'United States' 行)
    let nationalRatiosCalculated = {}; // 儲存由各州數據匯總計算的全國比例

    // 從後端獲取數據
    fetch('/get_chart_data')
        .then(response => response.json())
        .then(data => {
            allChartData = data.data; // 包含所有州和 'United States' 的數據
            nationalRatiosCalculated = data.nationalRatios; // 從各州數據匯總計算的全國比例

            // 顯示從各州匯總計算的全國比例
            nationalLongGunRatioSpan.textContent = (nationalRatiosCalculated.long_gun_ratio * 100).toFixed(1) + '%';
            nationalHandgunRatioSpan.textContent = (nationalRatiosCalculated.handgun_ratio * 100).toFixed(1) + '%';

            // Initial chart drawing
            updateChart('all');
        })
        .catch(error => {
            console.error('Error fetching chart data:', error);
            chartDiv.textContent = '載入資料時發生錯誤。請檢查伺服器是否運行。';
            // Even if fetch fails, try to draw empty chart to prevent further errors
            updateChart('all'); // Call updateChart again to ensure it runs even with empty data
        });

    // Function to draw the chart
    function updateChart(filterType, selectedState = null) {
        let displayData = [];
        let chartTitle = '';
        let xAxisTitle = '販售數量 (調整後)';
        let usePercentagesForX = false;
        let chartHeight = 600;
        let marginRight = 80;

        let handgunXValues = [];
        let longGunXValues = [];
        let states = [];

        // Filter out data points where total_adjusted_guns is 0, unless it's 'United States'
        const filterValidData = (data) => data.filter(d => d.total_adjusted_guns > 0 || d.state === 'United States');


        if (filterType === 'all') {
            displayData = filterValidData(allChartData).filter(d => d.state !== 'United States');
            // MODIFIED: Sort by total_adjusted_guns in ASCENDING order to show highest at top of chart
            displayData.sort((a, b) => a.total_adjusted_guns - b.total_adjusted_guns);
            chartTitle = '2022年美國各州槍枝販售比例 (長槍 vs. 短槍)';
            xAxisTitle = '比例 (%)';
            usePercentagesForX = true;
            chartHeight = displayData.length * 25 + 150;
            if (chartHeight < 600) chartHeight = 600;
        } else if (filterType === 'state' && selectedState) {
            displayData = filterValidData(allChartData).filter(d => d.state === selectedState);
            if (displayData.length > 0) {
                if (selectedState === 'United States') {
                    chartTitle = '2022年美國全國槍枝販售比例 (長槍 vs. 短槍)';
                } else {
                    chartTitle = `2022年 ${selectedState} 槍枝販售比例 (長槍 vs. 短槍)`;
                }
            } else {
                chartDiv.textContent = `沒有 ${selectedState} 的槍枝販售資料。`;
                Plotly.newPlot(chartDiv, [], {});
                return;
            }
        } else if (filterType === 'top_long_gun') {
            displayData = filterValidData(allChartData)
                .filter(d => d.state !== 'United States');
            // MODIFIED: Sort by long_gun_ratio in ASCENDING order to show highest at top of chart
            displayData.sort((a, b) => a.long_gun_ratio - b.long_gun_ratio);
            displayData = displayData.slice(0, 10); // Slice AFTER sorting all relevant data
            chartTitle = '2022年短槍販售比例最高10州';
            xAxisTitle = '比例 (%)';
            usePercentagesForX = true;
            chartHeight = 450;
            marginRight = 150;
        } else if (filterType === 'top_hand_gun') {
            displayData = filterValidData(allChartData)
                .filter(d => d.state !== 'United States');
            // MODIFIED: Sort by handgun_ratio in ASCENDING order to show highest at top of chart
            displayData.sort((a, b) => a.handgun_ratio - b.handgun_ratio);
            displayData = displayData.slice(0, 10); // Slice AFTER sorting all relevant data
            chartTitle = '2022年長槍販售比例最高10州';
            xAxisTitle = '比例 (%)';
            usePercentagesForX = true;
            chartHeight = 450;
            marginRight = 150;
        }

        // Assign values to the variables (now declared with `let` at the top)
        states = displayData.map(d => d.state);
        const handgunRatios = displayData.map(d => d.handgun_ratio);
        const longGunRatios = displayData.map(d => d.long_gun_ratio);

        handgunXValues = usePercentagesForX ? handgunRatios.map(r => r * 100) : displayData.map(d => d.handgun_adjusted);
        longGunXValues = usePercentagesForX ? longGunRatios.map(r => r * 100) : displayData.map(d => d.long_gun_adjusted);


        // Create text labels (percentages) for handgun sales
        const handgunText = handgunRatios.map(ratio => {
            return ratio > 0 ? (ratio * 100).toFixed(1) + '%' : '';
        });

        // Create text labels (percentages) for long gun sales
        const longGunText = longGunRatios.map(ratio => {
            return ratio > 0 ? (ratio * 100).toFixed(1) + '%' : '';
        });


        const trace1 = {
            y: states,
            x: handgunXValues,
            name: '短槍 (Handguns)',
            type: 'bar',
            orientation: 'h',
            marker: { color: '#ef553b' },
            hovertemplate: '<b>%{y}</b><br>' +
                           '槍枝類型: 短槍 (Handguns)<br>' +
                           (usePercentagesForX ? '比例: %{x:.1f}%' : '數量: %{x:,.0f}') +
                           '<extra></extra>',
            customdata: handgunRatios,
            text: handgunText,
            textposition: 'inside',
            insidetextfont: { color: 'white', size: 16 },
            insidetextanchor: 'start',
            textangle: 0,
            cliponaxis: false
        };

        const trace2 = {
            y: states,
            x: longGunXValues,
            name: '長槍 (Long Guns)',
            type: 'bar',
            orientation: 'h',
            marker: { color: '#636efa' },
            hovertemplate: '<b>%{y}</b><br>' +
                           '槍枝類型: 長槍 (Long Guns)<br>' +
                           (usePercentagesForX ? '比例: %{x:.1f}%' : '數量: %{x:,.0f}') +
                           '<extra></extra>',
            customdata: longGunRatios,
            text: longGunText,
            textposition: 'inside',
            insidetextfont: { color: 'white', size: 16 },
            insidetextanchor: 'start',
            textangle: 0,
            cliponaxis: false
        };

        const data = [trace1, trace2];

        const layout = {
            title: {
                text: chartTitle,
                font: {
                    size: 24,
                    color: '#334155'
                }
            },
            barmode: 'stack',
            xaxis: { title: xAxisTitle, automargin: true, range: usePercentagesForX ? [0, 100] : null },
            // MODIFIED: Use 'array' order based on our pre-sorted 'states' array
            yaxis: { title: '州別', automargin: true, categoryorder: 'array', categoryarray: states },
            height: chartHeight,
            bargap: 0.1,
            margin: { t: 80, b: 50, l: 120, r: marginRight },
            hovermode: 'y unified',
            plot_bgcolor: '#f8fafc',
            paper_bgcolor: '#ffffff',
            font: {
                family: 'Inter, sans-serif',
                color: '#475569'
            },
            uniformtext: { mode: 'hide', minreadable: 5 }
        };

        Plotly.newPlot(chartDiv, data, layout);
    }

    // Event listeners
    stateSelect.addEventListener('change', function() {
        const selectedValue = this.value;
        if (selectedValue === 'all') {
            updateChart('all');
        } else {
            updateChart('state', selectedValue);
        }
    });

    showTopLongBtn.addEventListener('click', function() {
        stateSelect.value = 'all'; // Reset dropdown for visual consistency
        updateChart('top_long_gun');
    });

    showTopHandBtn.addEventListener('click', function() {
        stateSelect.value = 'all'; // Reset dropdown for visual consistency
        updateChart('top_hand_gun');
    });
});

