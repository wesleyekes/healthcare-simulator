The Healthcare Pricing Simulator is structured as a full-stack web application composed of a Flask backend, a JavaScript/Bootstrap frontend, and a Chart.js visualization layer. The backend performs all core calculations involving elasticity, price changes, volume projections, revenue, and margin. The frontend provides responsive UI controls (sliders, dropdowns) and dynamically updates results using JavaScript’s Fetch API. The design goal was to create a simple but powerful simulation engine capable of producing results in real time while maintaining clean separation of concerns across components.

The overall application is centered around four primary files:
1) app.py (Flask backend and API endpoints)
2) index.html (UI layout and structure)
3) script.js (client-side logic, chart rendering, API calls)
4) data.csv (source dataset of procedures, prices, costs, and volumes)


Backend Design Choices:
The backend uses Flask because of its simplicity, flexibility, and readability—ideal for a focused CS50 project. Each route serves a narrow purpose:

1) /simulate receives user inputs (procedure, price, elasticity), performs elasticity-based calculations, and returns JSON.
2) /scenario generates Low/Base/High pricing models for comparison.
3) /explain_scenario integrates with the OpenAI API to produce natural-language interpretations of scenario outputs.

The pricing simulation is implemented in a dedicated helper function, simulate_price_change(), which computes percent price changes, volume adjustments using elasticity, and resulting revenue and margin. Centralizing this logic avoids duplication and ensures consistent behavior across single simulations and scenario comparisons.

A key design choice was storing data.csv in memory at application startup. This avoids repeated disk reads, keeps operations fast, and ensures the dataset is stable across requests. The data is intentionally simple, using a static CSV rather than a database, because dynamic persistence was not required for the scope of the project.

Using jsonify() instead of embedding results directly in HTML enables the frontend to remain reactive. The backend only computes values; it never concerns itself with presentation. This separation between logic and interface greatly simplifies debugging and modification.


Frontend Design Choices:
The frontend was intentionally designed using Bootstrap 5 to achieve a clean, professional appearance without requiring extensive custom CSS. The sliders, dropdown menus, cards, and layout blocks follow Bootstrap’s responsive grid system so the interface remains usable on different screen sizes.

The application relies on JavaScript's Fetch API rather than form submissions. This design decision enables true real-time simulation—updating the DOM without page reloads. The frontend requests new calculations using asynchronous calls, then dynamically updates the results section, dashboard cards, and revenue charts.

All charts are implemented using Chart.js, chosen for its lightweight footprint and minimal configuration. One challenge was ensuring charts update properly rather than stacking multiple instances. This is solved by storing chart references globally (revChart, scenChart) and calling .destroy() before creating a new chart. Without this step, the canvas would continuously layer new datasets, making the output unreadable.

The decision to place most logic in script.js ensures index.html remains clean and focused on structure rather than behavior. JavaScript handles all DOM manipulation, making the application more maintainable.


AI Integration Design:
The /explain_scenario endpoint integrates OpenAI’s GPT models to produce interpretive economic insights. This decision was made to elevate the simulator beyond raw numbers—allowing users to understand why certain results occur, not just what the results are.

The design pattern used is quite simple:

1) The frontend sends scenario data to the backend as JSON.
2) The backend constructs a structured prompt containing scenario numbers.
3) GPT returns a coherent explanation in 4–6 sentences.
4) The frontend displays the explanation inside a styled Bootstrap alert box.

Because API calls introduce network latency, the UI shows a temporary “Analyzing scenarios…” message for improved UX.
