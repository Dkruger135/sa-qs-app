export const FLOOR_FINISH_OPTIONS = Array.of(
  { value: "tile", label: "Floor Tiles" },
  { value: "laminate", label: "Laminate" },
  { value: "carpet", label: "Carpet" },
  { value: "screed", label: "Exposed Screed" }
);

export const ROOM_TYPES = Array.of(
  { value: "living", label: "Living / Dining" },
  { value: "kitchen", label: "Kitchen" },
  { value: "bedroom", label: "Bedroom" },
  { value: "bathroom", label: "Bathroom" },
  { value: "passage", label: "Passage" },
  { value: "garage", label: "Garage" }
);

function defaultFloorForType(type) {
  if (type === "bedroom") return "laminate";
  if (type === "garage") return "screed";
  return "tile";
}

function defaultWallFinishForType(type) {
  if (type === "bathroom") return "tile_and_paint";
  if (type === "kitchen") return "splashback_and_paint";
  return "paint";
}

function defaultCeilingForType(type) {
  if (type === "bathroom" || type === "kitchen") return "moisture_board";
  if (type === "garage") return "fibre_cement";
  return "gypsum_board";
}

function defaultSkirtingForType(type, floorFinish) {
  if (type === "bathroom" || type === "garage") return "none";
  if (floorFinish === "tile") return "tile_skirting";
  return "timber_skirting";
}

export function defaultCupboardLmForRoom(type, areaM2) {
  if (type === "bedroom") {
    return Math.max(1.2, Math.min(3.6, +(Math.sqrt(areaM2) * 0.55).toFixed(1)));
  }
  if (type === "kitchen") {
    return Math.max(2.4, Math.min(7.2, +(Math.sqrt(areaM2) * 1.15).toFixed(1)));
  }
  return 0;
}

function defaultFittingsForRoom(type, cupboardLm) {
  if (type === "bathroom") return "WC, basin, shower/bath & mixers";
  if (type === "kitchen") return `${cupboardLm} m units, sink & stove point`;
  if (type === "bedroom") return `${cupboardLm} m built-in cupboard (BIC)`;
  return "Standard ironmongery & switches";
}

export function normalizeRoom(raw, idx = 0) {
  const type = ROOM_TYPES.some((t) => t.value === raw?.type) ? raw.type : "living";
  const length = Math.max(1, +(Number(raw?.length) || 3.6).toFixed(2));
  const width = Math.max(1, +(Number(raw?.width) || 3.2).toFixed(2));
  const areaM2 =
    Number(raw?.areaM2) > 0 ? +Number(raw.areaM2).toFixed(2) : +(length * width).toFixed(2);
  const heightM = Math.max(2.2, Math.min(4.5, +(Number(raw?.heightM) || 2.7).toFixed(2)));

  const hasPdfFloor = Boolean(raw?.floorFinish);
  const hasPdfWall = Boolean(raw?.wallFinish);
  const hasPdfCeiling = Boolean(raw?.ceilingType);
  const hasPdfSkirting = Boolean(raw?.skirtingType);
  const hasPdfCupboards =
    raw?.cupboardLm !== null &&
    raw?.cupboardLm !== undefined &&
    Number.isFinite(Number(raw.cupboardLm));
  const hasPdfFittings = Boolean(raw?.fittingsNote);

  const floorFinish = hasPdfFloor ? raw.floorFinish : defaultFloorForType(type);
  const cupboardLm = hasPdfCupboards
    ? Math.max(0, +Number(raw.cupboardLm).toFixed(1))
    : defaultCupboardLmForRoom(type, areaM2);

  return {
    id: raw?.id || `room-${idx + 1}`,
    name: String(raw?.name || `Room ${idx + 1}`).trim(),
    type,
    length,
    width,
    areaM2,
    heightM,
    floorFinish,
    wallFinish: hasPdfWall ? raw.wallFinish : defaultWallFinishForType(type),
    ceilingType: hasPdfCeiling ? raw.ceilingType : defaultCeilingForType(type),
    corniceType: raw?.corniceType || (type === "garage" ? "none" : "cove_75mm"),
    skirtingType: hasPdfSkirting ? raw.skirtingType : defaultSkirtingForType(type, floorFinish),
    cupboardLm,
    fittingsNote: hasPdfFittings
      ? String(raw.fittingsNote)
      : defaultFittingsForRoom(type, cupboardLm),
    source: raw?.source === "pdf" ? "pdf" : "default",
    missingFlags: Array.of(
      ...(!hasPdfFloor ? Array.of("floor") : Array.of()),
      ...(!hasPdfWall ? Array.of("walls") : Array.of()),
      ...(!hasPdfCeiling ? Array.of("ceiling") : Array.of()),
      ...(!hasPdfSkirting && type !== "bathroom" && type !== "garage"
        ? Array.of("skirting")
        : Array.of()),
      ...(!hasPdfCupboards && (type === "bedroom" || type === "kitchen")
        ? Array.of("cupboards")
        : Array.of()),
      ...(!hasPdfFittings ? Array.of("fittings") : Array.of())
    ),
  };
}

export function generateStarterRooms({ totalAreaM2 = 0, bedrooms = 0, bathrooms = 0 }) {
  const total = Math.max(0, Number(totalAreaM2) || 0);
  const beds = Math.max(0, Math.min(12, Math.round(Number(bedrooms) || 0)));
  const baths = Math.max(0, Math.min(10, Math.round(Number(bathrooms) || 0)));
  if (total === 0 && beds === 0 && baths === 0) return Array.of();

  const effTotal = total > 0 ? total : Math.max(45, beds * 26 + baths * 12 + 32);
  const effBeds = beds > 0 ? beds : 1;
  const effBaths = baths > 0 ? baths : 1;

  const list = Array.of();
  const livingArea = +(effTotal * 0.28).toFixed(1);
  const kitchenArea = +(effTotal * 0.12).toFixed(1);
  const bathEach = +Math.max(4.2, Math.min(8.5, (effTotal * 0.11) / effBaths)).toFixed(1);
  const passageArea = +Math.max(4, effTotal * 0.07).toFixed(1);
  const used = livingArea + kitchenArea + bathEach * effBaths + passageArea;
  const bedEach = +Math.max(8.5, (effTotal - used) / effBeds).toFixed(1);

  const dims = (a, ratio = 1.25) => ({
    length: +Math.sqrt(a * ratio).toFixed(2),
    width: +Math.sqrt(a / ratio).toFixed(2),
    areaM2: a,
  });

  list.push(
    normalizeRoom({ id: "living-1", name: "Lounge / Dining", type: "living", ...dims(livingArea, 1.35) }, 0)
  );
  list.push(
    normalizeRoom({ id: "kitchen-1", name: "Kitchen", type: "kitchen", ...dims(kitchenArea, 1.2) }, 1)
  );

  for (let b = 0; b < effBeds; b += 1) {
    const label = b === 0 ? "Main Bedroom" : `Bedroom ${b + 1}`;
    const area = b === 0 ? +(bedEach * 1.18).toFixed(1) : bedEach;
    list.push(
      normalizeRoom({ id: `bed-${b + 1}`, name: label, type: "bedroom", ...dims(area, 1.15) }, list.length)
    );
  }

  for (let w = 0; w < effBaths; w += 1) {
    const label = w === 0 ? "Main En-Suite" : `Bathroom ${w + 1}`;
    list.push(
      normalizeRoom({ id: `bath-${w + 1}`, name: label, type: "bathroom", ...dims(bathEach, 1.25) }, list.length)
    );
  }

  list.push(
    normalizeRoom({ id: "passage-1", name: "Passage", type: "passage", ...dims(passageArea, 3.2) }, list.length)
  );
  return list;
}

export function rollupRoomSchedule(rooms = [], prices = {}) {
  const tileRate = (prices.floorTilePerM2 ?? 420) + 210;
  const laminateRate = (prices.laminatePerM2 ?? 390) + 185;
  const carpetRate = (prices.carpetPerM2 ?? 340) + 165;
  const screedRate = 145;
  const paintRate = (prices.interiorPaintPerLitre ?? 115) * 0.42 + 62;
  const wallTileRate = 540;
  const ceilingBoardRate = 345;
  const moistureCeilingRate = 405;
  const corniceRate = 95;
  const timberSkirtingRate = 145;
  const tileSkirtingRate = 125;
  const bicPerLm = prices.cupboardPerLm?.melamine ?? 3450;

  const totals = {
    floorTileM2: 0,
    floorTileZar: 0,
    laminateM2: 0,
    laminateZar: 0,
    carpetM2: 0,
    carpetZar: 0,
    screedM2: 0,
    screedZar: 0,
    paintM2: 0,
    paintZar: 0,
    wallTileM2: 0,
    wallTileZar: 0,
    ceilingM2: 0,
    ceilingZar: 0,
    corniceM: 0,
    corniceZar: 0,
    skirtingM: 0,
    skirtingZar: 0,
    cupboardLm: 0,
    cupboardZar: 0,
    fittingsZar: 0,
    defaultCount: 0,
  };

  rooms.forEach((room) => {
    const area = Math.max(0, Number(room.areaM2) || 0);
    const perim = 2 * ((Number(room.length) || 0) + (Number(room.width) || 0));
    const netWallM2 = Math.max(0, perim * (Number(room.heightM) || 2.7) * 0.84);
    const roomCupboardLm = Math.max(0, Number(room.cupboardLm) || 0);

    if (room.floorFinish === "tile") {
      totals.floorTileM2 += area;
      totals.floorTileZar += area * tileRate;
    } else if (room.floorFinish === "laminate") {
      totals.laminateM2 += area;
      totals.laminateZar += area * laminateRate;
    } else if (room.floorFinish === "carpet") {
      totals.carpetM2 += area;
      totals.carpetZar += area * carpetRate;
    } else {
      totals.screedM2 += area;
      totals.screedZar += area * screedRate;
    }

    if (room.wallFinish === "tile_and_paint") {
      const tiled = netWallM2 * 0.65;
      const painted = netWallM2 * 0.35 + area;
      totals.wallTileM2 += tiled;
      totals.wallTileZar += tiled * wallTileRate;
      totals.paintM2 += painted;
      totals.paintZar += painted * paintRate;
    } else if (room.wallFinish === "splashback_and_paint") {
      const tiled = Math.min(8, netWallM2 * 0.22);
      const painted = Math.max(0, netWallM2 - tiled) + area;
      totals.wallTileM2 += tiled;
      totals.wallTileZar += tiled * wallTileRate;
      totals.paintM2 += painted;
      totals.paintZar += painted * paintRate;
    } else {
      const painted = netWallM2 + area;
      totals.paintM2 += painted;
      totals.paintZar += painted * paintRate;
    }

    const ceilRate =
      room.ceilingType === "moisture_board" ? moistureCeilingRate : ceilingBoardRate;
    totals.ceilingM2 += area;
    totals.ceilingZar += area * ceilRate;

    if (room.corniceType !== "none") {
      totals.corniceM += perim;
      totals.corniceZar += perim * corniceRate;
    }

    if (room.skirtingType !== "none") {
      const doorDeduction = room.type === "passage" ? 2.7 : 0.9;
      const netSkirt = Math.max(0, perim - doorDeduction - roomCupboardLm);
      const sRate =
        room.skirtingType === "tile_skirting" ? tileSkirtingRate : timberSkirtingRate;
      totals.skirtingM += netSkirt;
      totals.skirtingZar += netSkirt * sRate;
    }

    totals.cupboardLm += roomCupboardLm;
    const roomCupboardCost = roomCupboardLm * bicPerLm;
    totals.cupboardZar += roomCupboardCost;

    if (room.type === "bathroom") totals.fittingsZar += 26500;
    else if (room.type === "kitchen") totals.fittingsZar += 42000 + roomCupboardCost;
    else if (room.type === "bedroom") totals.fittingsZar += roomCupboardCost;
    else totals.fittingsZar += Math.round(perim * 135) + roomCupboardCost;
    if (Array.isArray(room.missingFlags) && room.missingFlags.length > 0) {
      totals.defaultCount += 1;
    }
  });

  const grandTotal =
    totals.floorTileZar +
    totals.laminateZar +
    totals.carpetZar +
    totals.screedZar +
    totals.paintZar +
    totals.wallTileZar +
    totals.ceilingZar +
    totals.corniceZar +
    totals.skirtingZar +
    totals.fittingsZar;

  return { ...totals, grandTotal };
}
