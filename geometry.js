export function getFootprintMetrics(room = {}) {
  const length = Math.max(0, Number(room.length) || 0);
  const width = Math.max(0, Number(room.width) || 0);
  const rectArea = +(length * width).toFixed(2);
  const rectPerimeter = +(2 * (length + width)).toFixed(2);

  const hasTrueArea =
    room.trueFloorAreaM2 !== null &&
    room.trueFloorAreaM2 !== undefined &&
    Number.isFinite(Number(room.trueFloorAreaM2));
  const hasTruePerim =
    room.trueExternalPerimeterM !== null &&
    room.trueExternalPerimeterM !== undefined &&
    Number.isFinite(Number(room.trueExternalPerimeterM));

  const storeys = Math.max(1, Math.round(Number(room.storeys) || 1));
  const areaM2 = hasTrueArea
    ? +Math.max(0, Number(room.trueFloorAreaM2)).toFixed(2)
    : +(rectArea * storeys).toFixed(2);
  const hasTrueFootprintArea =
    room.trueFootprintAreaM2 !== null &&
    room.trueFootprintAreaM2 !== undefined &&
    Number.isFinite(Number(room.trueFootprintAreaM2));
  const footprintAreaM2 = hasTrueFootprintArea
    ? +Math.max(0, Number(room.trueFootprintAreaM2)).toFixed(2)
    : hasTrueArea
      ? +(areaM2 / storeys).toFixed(2)
      : rectArea;
  const perimeterM = hasTruePerim
    ? +Math.max(0, Number(room.trueExternalPerimeterM)).toFixed(2)
    : rectPerimeter;

  const planShape = room.planShape || "rectangle";
  const complexShape = planShape !== "rectangle" && footprintAreaM2 > 0 && perimeterM > 0;

  const shapeRoofWaste =
    planShape === "u-shape" || planShape === "angled"
      ? 1.16
      : planShape === "l-shape" || planShape === "t-shape"
        ? 1.12
        : 1;

  const corners = Math.max(4, Math.round(Number(room.externalCornerCount) || 4));
  const extraCorners = Math.max(0, corners - 4);

  return {
    areaM2,
    footprintAreaM2,
    perimeterM,
    planShape,
    complexShape,
    shapeRoofWaste,
    corners,
    extraCorners,
  };
}
