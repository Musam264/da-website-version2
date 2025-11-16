import React, { useMemo } from "react";

// Static status data - moved outside component to avoid recreation
const STATUS_LABELS = {
  online: "Online",
  offline: "Offline",
  onHold: "OnHold"
};

const STATUS_COLORS = {
  online: "#44ff00",
  offline: "#ff0000",
  onHold: "#ffea00"
};

const ObjectStatus = React.memo(({ status = "online" }) => {
  const currentStatusColor = useMemo(
    () => STATUS_COLORS[status] || STATUS_COLORS.online,
    [status]
  );
  const currentStatusLabel = useMemo(
    () => STATUS_LABELS[status] || status,
    [status]
  );
  const className = useMemo(
    () => `object__status object__status--${status}`,
    [status]
  );

  return (
    <div className={className}>
      <div className="object__status-inner">
        <div 
          className="object__status-indicator" 
          style={{ backgroundColor: currentStatusColor }}
        ></div>
        <div className="object__status-label">{currentStatusLabel}</div>
      </div>
    </div>
  );
});
ObjectStatus.displayName = "ObjectStatus";

export default ObjectStatus;

