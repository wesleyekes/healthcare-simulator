// Update price function --> gives users real-time feedback on the price change using the slider
function updatePrice() {
    const value = document.getElementById("priceSlider").value;
    document.getElementById("priceValue").innerText = value;
}

// Update elasticity as user moves slider
function updateElasticity() {
    const value = document.getElementById("elasticitySlider").value;
    document.getElementById("elasticityValue").innerText = value;
}

// Sends a request to the backend to compute new volume, revenue, and margin based on the price and elasticity
async function runSimulation() {
    const procedure = document.getElementById("procedure").value;
    const price = parseFloat(document.getElementById("priceSlider").value);
    const elasticity = parseFloat(document.getElementById("elasticitySlider").value);

    // Sends a POST request to Flask backend
    const response = await fetch("/simulate", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            procedure,
            price,
            elasticity
        })
    });

    const data = await response.json();

    // Updates UI components using the simulation results
    displayResults(data);
    updateCards(data);
    updateRevenueChart(data.old_revenue, data.new_revenue);
}

// Displays detailed simulation outputs in the "Results" box
function displayResults(data) {
    document.getElementById("results").innerHTML = `
        <p><strong>Old Price:</strong> $${data.old_price}</p>
        <p><strong>New Price:</strong> $${data.new_price}</p>

        <p><strong>Old Volume:</strong> ${data.old_volume}</p>
        <p><strong>New Volume:</strong> ${data.new_volume.toFixed(2)}</p>

        <p><strong>Old Revenue:</strong> $${data.old_revenue.toFixed(2)}</p>
        <p><strong>New Revenue:</strong> $${data.new_revenue.toFixed(2)}</p>

        <p><strong>New Margin:</strong> $${data.new_margin.toFixed(2)}</p>
    `;
}

// Revenue comparison bar chart (old vs. new)
let revChart;

function updateRevenueChart(old_rev, new_rev) {
    const ctx = document.getElementById("revenueChart").getContext("2d");

    // Destroys existing chart to prevent overlap
    if (revChart) revChart.destroy();

    // Builds the chart:
    revChart = new Chart(ctx, {
        type: "bar",
        data: {
            labels: ["Old Revenue", "New Revenue"],
            datasets: [{
                label: "Revenue",
                data: [old_rev, new_rev],
                backgroundColor: ["#6BB9F0", "#3A99D9"]
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Conducts scenario analysis (low, base, and high price comparison)
async function runScenario() {
    const procedure = document.getElementById("procedure").value;
    const elasticity = parseFloat(document.getElementById("elasticitySlider").value);

    // Shows loading message while waiting for the OpenAI explanation
    const insightBox = document.getElementById("scenarioInsight");
    insightBox.style.display = "block";
    insightBox.innerText = "Analyzing scenarios…";

    // Sends request to backened for the 3-scenario results
    const response = await fetch("/scenario", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            procedure,
            elasticity
        })
    });

    const data = await response.json();

    // Update UI sections
    displayScenarioResults(data);
    updateScenarioChart(data.Low.revenue, data.Base.revenue, data.High.revenue);

    // Calls OpenAI API
    generateScenarioExplanation(data);
}
// Displays scenario-by-scenario numeric breakdown
function displayScenarioResults(d) {
    let html = "<h2>Scenario Comparison</h2>";
    for (let key of ["Low", "Base", "High"]) {
        html += `
            <p><strong>${key} Price:</strong> $${d[key].price.toFixed(2)}</p>
            <p>Volume: ${d[key].volume.toFixed(2)}</p>
            <p>Revenue: $${d[key].revenue.toFixed(2)}</p>
            <p>Margin: $${d[key].margin.toFixed(2)}</p>
            <hr>
        `;
    }
    document.getElementById("scenarioResults").innerHTML = html;
}

// Bar chart comparing low vs. base high revenue
let scenChart;

function updateScenarioChart(lowRevenue, baseRevenue, highRevenue) {
    const ctx = document.getElementById("scenarioChart").getContext("2d");

    if (scenChart) scenChart.destroy();

    scenChart = new Chart(ctx, {
        type: "bar",
        data: {
            labels: ["Low Price", "Base Case", "High Price"],
            datasets: [{
                label: "Scenario Revenue",
                data: [lowRevenue, baseRevenue, highRevenue],
                backgroundColor: ["#F5B7B1", "#A3E4D7", "#1ABC9C"]
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Updates summary metric cards (revenue, margin, volume, etc.)
function updateCards(d) {
    // Revenue Card
    document.getElementById("revValue").innerHTML = `
        $${d.new_revenue.toFixed(2)}
    `;

    // Margin Card
    document.getElementById("marginValue").innerHTML = `
        $${d.new_margin.toFixed(2)}
    `;

    // Volume Card
    document.getElementById("volumeValue").innerHTML = `
      ${d.new_volume.toFixed(2)}
    `;

    // Elasticity Card
    const elasticity = document.getElementById("elasticitySlider").value;
    document.getElementById("elasticityValueCard").innerHTML = elasticity;
}

// Fetches AI-generasted insight from backend
async function generateScenarioExplanation(scenarioData) {

    const response = await fetch("/explain_scenario", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(scenarioData)
    });

    const result = await response.json();
    const insightBox = document.getElementById("scenarioInsight");

    insightBox.style.display = "block";
    insightBox.innerText = result.explanation;
}
