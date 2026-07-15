# Cold Room Operational Intelligence (COI)

**Tagline:**\
*Transform sensor data into operational insights by identifying events,
explaining their causes, measuring their business impact, and
recommending corrective actions.*

------------------------------------------------------------------------

# Module Synopsis

The **Cold Room Operational Intelligence (COI)** module continuously
analyzes multiple sensor inputs---including **temperature, humidity,
door status, CO₂ concentration, configured temperature/humidity set
points, and timestamps**---to automatically detect operational events
and determine their likely root cause.

Rather than displaying isolated sensor readings, the module correlates
events across different data streams to answer critical operational
questions such as:

-   Why did the temperature rise?
-   Was the excursion caused by prolonged door opening?
-   Did high humidity occur during product loading?
-   Is the cooling system becoming inefficient?
-   Is the room recovering within acceptable limits?

The module converts raw telemetry into actionable intelligence by
identifying patterns, assigning probable causes, calculating operational
impact, and recommending corrective actions. This enables warehouse
managers, quality teams, and maintenance personnel to make faster,
data-driven decisions while improving compliance, reducing product
spoilage, and optimizing cold room performance.

------------------------------------------------------------------------

# Data Sources

  Data Source             Purpose
  ----------------------- ---------------------------------------------
  Temperature             Primary environmental monitoring
  Humidity                Product quality monitoring
  Door Sensor             Detect loading/unloading and human activity
  CO₂ Sensor              Ventilation and occupancy analysis
  Temperature Set Point   Deviation and compliance calculation
  Humidity Set Point      Compliance evaluation
  Timestamp               Event sequencing and duration analysis

------------------------------------------------------------------------

# Core Intelligence Engine

Instead of monitoring each sensor independently, the module correlates
them into a single event timeline.

Example:

``` text
09:00  Door Open
   ↓
09:03  Humidity +12%
   ↓
09:05  Temperature +3°C
   ↓
09:09  Door Closed
   ↓
09:18  Temperature returns to set point
```

**System Conclusion**

> Loading operation detected. Temporary temperature excursion caused by
> prolonged door opening. Recovery completed within 13 minutes. No
> maintenance action required.

------------------------------------------------------------------------

# Key Features

## 1. Event Correlation

Automatically combines multiple sensor events into a single operational
incident.

Instead of: - Door opened - Temperature increased - Humidity increased

Display: \> **Cold Room Loading Event**

------------------------------------------------------------------------

## 2. Root Cause Analysis

  Condition                          Possible Cause
  ---------------------------------- ----------------------------
  Temperature ↑ + Door Open          Loading/Unloading
  Temperature ↑ + Door Closed        Refrigeration issue
  Humidity ↑ + Door Open             Ambient air intrusion
  CO₂ ↑ + Door Closed                Poor ventilation
  Frequent Temperature Fluctuation   Frequent door usage
  Slow Recovery                      Cooling system degradation

------------------------------------------------------------------------

## 3. Compliance Monitoring

Continuously compares live readings against configured set points.

Example:

-   Temperature Set Point: **2°C--8°C**
-   Current Temperature: **9.2°C**
-   Deviation: **+1.2°C**
-   Status: **Out of Range**

------------------------------------------------------------------------

## 4. Excursion Analysis

For every excursion, capture:

-   Start Time
-   End Time
-   Maximum Deviation
-   Duration
-   Recovery Time
-   Root Cause
-   Product Risk

------------------------------------------------------------------------

## 5. Recovery Performance

Measure how efficiently the cold room returns to normal after an event.

Example:

``` text
Door Open
   ↓
Temperature Increased
   ↓
Door Closed
   ↓
Recovery Completed

Recovery Time: 18 min
Target: 15 min
Status: Slow Recovery
```

------------------------------------------------------------------------

## 6. Operational Timeline

``` text
08:00  Normal
09:12  Door Open
09:18  Humidity Increased
09:20  Temperature Excursion
09:34  Recovered
10:10  Normal
```

------------------------------------------------------------------------

## 7. Cold Room Health Score

Calculate an overall health score.

Example:

-   Overall Health: **96%**
-   Temperature Stability: **98%**
-   Humidity Stability: **94%**
-   Door Efficiency: **90%**
-   Recovery Performance: **96%**
-   Compliance: **100%**

------------------------------------------------------------------------

## 8. Predictive Insights

Identify recurring operational trends such as:

-   Frequent door openings during dispatch
-   Afternoon temperature excursions
-   Increasing recovery times
-   Rising CO₂ levels
-   Seasonal humidity patterns

------------------------------------------------------------------------

## 9. Smart Recommendations

Each detected event includes recommended actions.

**Detected Issue** - Frequent temperature excursions during dispatch.

**Recommendations** - Reduce door opening duration. - Install PVC strip
curtains. - Increase pre-cooling before dispatch. - Review loading
procedures.

------------------------------------------------------------------------

# Example Dashboard Card

``` text
Cold Room Operational Intelligence

Health Score: 96%

Today's Events
- Loading Operations: 8
- Temperature Excursions: 2
- Humidity Excursions: 1
- Door Events: 37

Latest Incident
09:15 AM

Door Open
↓
Humidity Increased
↓
Temperature +2.4°C
↓
Recovered in 14 min

Cause: Loading Activity
Impact: Low

Recommendation:
Reduce door opening duration during loading.
```

------------------------------------------------------------------------

# Business Value

The COI module shifts the conversation from **"What are my sensor
readings?"** to **"What is happening in my cold room, why is it
happening, and what should I do next?"**

This provides operational intelligence instead of simple monitoring,
enabling: - Faster root-cause identification - Improved compliance -
Reduced product spoilage - Better maintenance planning - Higher
operational efficiency

By combining multiple sensor streams into actionable insights,
Thinxsense becomes an **Operational Intelligence Platform** rather than
just another IoT monitoring dashboard.
