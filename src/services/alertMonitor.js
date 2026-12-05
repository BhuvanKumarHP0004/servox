const config = require("../config/env");
const { evaluateOperationalAlerts } = require("./alertService");

let monitorTimer = null;

function startAlertMonitor() {
  if (!config.alerts.monitorEnabled || monitorTimer) {
    return;
  }

  const runScan = async () => {
    try {
      await evaluateOperationalAlerts();
    } catch (err) {
      console.error("Alert monitor scan error:", err.message);
    }
  };

  // Run initial evaluation shortly after startup, then poll on interval
  setTimeout(runScan, 1500).unref();
  monitorTimer = setInterval(runScan, config.alerts.pollIntervalMs);
  if (typeof monitorTimer.unref === "function") {
    monitorTimer.unref();
  }
  console.log(
    `Operational Alert Monitor active (poll=${config.alerts.pollIntervalMs}ms, kitchenSLA=${config.alerts.kitchenDelayMinutes}m, waiterSLA=${config.alerts.waiterDelaySeconds}s)`
  );
}

function stopAlertMonitor() {
  if (monitorTimer) {
    clearInterval(monitorTimer);
    monitorTimer = null;
  }
}

module.exports = {
  startAlertMonitor,
  stopAlertMonitor,
};
