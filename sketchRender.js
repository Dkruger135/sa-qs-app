export function drawElevationAndPlanSketch(project) {
  const canvas = document.createElement("canvas");
  canvas.width = 1100;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");

  const length = Math.max(2, Number(project?.room?.length) || 6);
  const width = Math.max(2, Number(project?.room?.width) || 4);
  const wallHeight = Math.max(2, Number(project?.room?.wallHeight) || 2.7);
  const planShape = project?.room?.planShape || "rectangle";
  const trueArea =
    Number(project?.room?.trueFloorAreaM2) > 0
      ? Number(project.room.trueFloorAreaM2)
      : +(length * width).toFixed(1);
  const pitchDeg = Math.max(3, Math.min(45, Number(project?.roof?.pitchDeg) || 20));
  const roofStyle = project?.roof?.roofStyle || "gable";
  const covering = project?.roof?.coveringType || "ibr";
  const doors = Math.max(0, Number(project?.openings?.doorCount) || 0);
  const windows = Math.max(0, Number(project?.openings?.windowCount) || 0);

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText(
    `Scaled Concept Elevation & Plan (${planShape}) — ${trueArea} m2 (H: ${wallHeight}m)`,
    28,
    40
  );
  ctx.fillStyle = "#475569";
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillText(
    `Roof: ${roofStyle} | Covering: ${covering} | Pitch: ${pitchDeg} deg | Doors: ${doors} | Windows: ${windows}`,
    28,
    62
  );

  const elevBoxX = 50;
  const elevGroundY = 345;
  const maxElevW = 460;
  const maxElevH = 195;
  const riseM =
    roofStyle === "mono"
      ? length * Math.tan((pitchDeg * Math.PI) / 180)
      : (width / 2) * Math.tan((pitchDeg * Math.PI) / 180);
  const totalH = wallHeight + Math.min(riseM, 3.5);
  const elevScale = Math.min(maxElevW / length, maxElevH / totalH);

  const wallPxW = length * elevScale;
  const wallPxH = wallHeight * elevScale;
  const roofPxH = Math.min(riseM, 3.5) * elevScale;
  const wallX = elevBoxX + (maxElevW - wallPxW) / 2;
  const wallY = elevGroundY - wallPxH;

  ctx.strokeStyle = "#334155";
  ctx.beginPath();
  ctx.moveTo(elevBoxX - 10, elevGroundY);
  ctx.lineTo(elevBoxX + maxElevW + 10, elevGroundY);
  ctx.stroke();

  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(wallX, wallY, wallPxW, wallPxH);
  ctx.strokeStyle = "#1e293b";
  ctx.strokeRect(wallX, wallY, wallPxW, wallPxH);

  ctx.fillStyle = covering === "concreteTile" ? "#9a3412" : "#334155";
  ctx.beginPath();
  if (roofStyle === "mono") {
    ctx.moveTo(wallX - 12, wallY);
    ctx.lineTo(wallX + wallPxW + 12, wallY - roofPxH);
    ctx.lineTo(wallX + wallPxW + 12, wallY);
  } else if (roofStyle === "hip") {
    const inset = wallPxW * 0.16;
    ctx.moveTo(wallX - 12, wallY);
    ctx.lineTo(wallX + inset, wallY - roofPxH);
    ctx.lineTo(wallX + wallPxW - inset, wallY - roofPxH);
    ctx.lineTo(wallX + wallPxW + 12, wallY);
  } else {
    ctx.moveTo(wallX - 12, wallY);
    ctx.lineTo(wallX + wallPxW / 2, wallY - roofPxH);
    ctx.lineTo(wallX + wallPxW + 12, wallY);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("FRONT ELEVATION", elevBoxX + 165, 385);

  const planBoxX = 600;
  const planBoxY = 115;
  const maxPlanW = 430;
  const maxPlanH = 225;
  const planScale = Math.min(maxPlanW / length, maxPlanH / width);
  const planW = length * planScale;
  const planH = width * planScale;
  const planX = planBoxX + (maxPlanW - planW) / 2;
  const planY = planBoxY + (maxPlanH - planH) / 2;

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (planShape === "l-shape") {
    ctx.moveTo(planX, planY);
    ctx.lineTo(planX + planW, planY);
    ctx.lineTo(planX + planW, planY + planH * 0.45);
    ctx.lineTo(planX + planW * 0.48, planY + planH * 0.45);
    ctx.lineTo(planX + planW * 0.48, planY + planH);
    ctx.lineTo(planX, planY + planH);
  } else if (planShape === "u-shape") {
    ctx.moveTo(planX, planY);
    ctx.lineTo(planX + planW, planY);
    ctx.lineTo(planX + planW, planY + planH);
    ctx.lineTo(planX + planW * 0.7, planY + planH);
    ctx.lineTo(planX + planW * 0.7, planY + planH * 0.42);
    ctx.lineTo(planX + planW * 0.3, planY + planH * 0.42);
    ctx.lineTo(planX + planW * 0.3, planY + planH);
    ctx.lineTo(planX, planY + planH);
  } else {
    ctx.rect(planX, planY, planW, planH);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillText(`${trueArea.toFixed(1)} m2 (${planShape})`, planX + 14, planY + 24);
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("FLOOR PLAN FOOTPRINT", planBoxX + 135, 385);

  return canvas.toDataURL("image/png");
}
