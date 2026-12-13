import FootprintForm from "../components/FootprintForm";
import PreliminariesForm from "../components/PreliminariesForm";
import DemolitionForm from "../components/DemolitionForm";
import EarthworksForm from "../components/EarthworksForm";
import RebarForm from "../components/RebarForm";
import FoundationWallsForm from "../components/FoundationWallsForm";
import SurfaceBedForm from "../components/SurfaceBedForm";
import OpeningsForm from "../components/OpeningsForm";
import StructuralConcreteForm from "../components/StructuralConcreteForm";
import RoofingForm from "../components/RoofingForm";
import PlumbingTileForm from "../components/PlumbingTileForm";
import ElectricalTileForm from "../components/ElectricalTileForm";
import FinishesForm from "../components/FinishesForm";
import RoomForm from "../components/RoomForm";
import Stage7Form from "../components/Stage7Form";
import ExtrasForm from "../components/ExtrasForm";

export function buildTradeStages(state, setters, estimate, prices, onFootprintChange) {
  const {
    room,
    preliminaries,
    earthworks,
    rebar,
    foundationWalls,
    surfaceBed,
    openings,
    structural,
    roof,
    plumbing,
    electrical,
    finishes,
    secondFix,
    externalWorks,
  } = state;

  const sanitaryShare = estimate.secondFix.sanitaryTotalCost ?? 0;
  const elecTrimShare = estimate.secondFix.electricalTrimTotalCost ?? 0;
  const extrasState = room.extras || {};
  const demoState = room.demolition || {};

  return [
    {
      id: "site",
      icon: "📐",
      label: "Site & P&Gs",
      amount: estimate.preliminaries.totalCost,
      content: (
        <>
          <FootprintForm room={room} onChange={onFootprintChange} />
          <PreliminariesForm preliminaries={preliminaries} onChange={setters.setPreliminaries} />
        </>
      ),
    },
    {
      id: "demolition",
      icon: "🔨",
      label: "Demolition & Alterations",
      amount: estimate.demolition.totalCost,
      content: (
        <DemolitionForm
          demolition={demoState}
          onChange={(nextDemo) => setters.setRoom({ ...room, demolition: nextDemo })}
        />
      ),
    },
    {
      id: "concrete",
      icon: "⛏️",
      label: "Concrete & Steel",
      amount:
        estimate.earthworks.totalCost +
        estimate.rebar.totalCost +
        estimate.surfaceBed.totalCost +
        estimate.structural.totalCost,
      content: (
        <>
          <EarthworksForm earthworks={earthworks} onChange={setters.setEarthworks} />
          <RebarForm rebar={rebar} onChange={setters.setRebar} />
          <SurfaceBedForm surfaceBed={surfaceBed} onChange={setters.setSurfaceBed} />
          <StructuralConcreteForm structural={structural} onChange={setters.setStructural} />
        </>
      ),
    },
    {
      id: "brickwork",
      icon: "🧱",
      label: "Brickwork & Openings",
      amount:
        estimate.foundationWalls.totalCost +
        estimate.wetWorks.totalCost +
        estimate.openings.totalCost,
      content: (
        <>
          <FoundationWallsForm
            foundationWalls={foundationWalls}
            onChange={setters.setFoundationWalls}
          />
          <OpeningsForm
            openings={openings}
            internalWallLengthM={room.internalWallLengthM}
            onChangeOpenings={setters.setOpenings}
            onChangeInternalWall={(val) =>
              setters.setRoom({ ...room, internalWallLengthM: val })
            }
          />
        </>
      ),
    },
    {
      id: "roofing",
      icon: "🏠",
      label: "Roofing",
      amount: estimate.roofing.totalCost,
      content: <RoofingForm roof={roof} onChange={setters.setRoof} />,
    },
    {
      id: "plumbing",
      icon: "🚿",
      label: "Plumbing & Sanitary",
      amount: estimate.plumbing.totalCost + sanitaryShare,
      content: (
        <PlumbingTileForm
          plumbing={plumbing}
          secondFix={secondFix}
          onChangePlumbing={setters.setPlumbing}
          onChangeSecondFix={setters.setSecondFix}
        />
      ),
    },
    {
      id: "electrical",
      icon: "💡",
      label: "Electrical & Fittings",
      amount: estimate.electrical.totalCost + elecTrimShare,
      content: (
        <ElectricalTileForm
          electrical={electrical}
          secondFix={secondFix}
          onChangeElectrical={setters.setElectrical}
          onChangeSecondFix={setters.setSecondFix}
        />
      ),
    },
    {
      id: "finishes",
      icon: "🎨",
      label: "All Finishes",
      amount:
        estimate.plasterPaint.totalCost +
        estimate.ceilings.totalCost +
        estimate.flooring.cost +
        estimate.cupboards.cost,
      content: (
        <>
          <FinishesForm
            finishes={finishes}
            room={room}
            onChangeFinishes={setters.setFinishes}
            onChangeRoom={setters.setRoom}
          />
          <RoomForm room={room} prices={prices} onChange={setters.setRoom} />
        </>
      ),
    },
    {
      id: "externals",
      icon: "🌿",
      label: "External Works",
      amount: estimate.externalWorks.totalCost,
      content: (
        <Stage7Form
          externalWorks={externalWorks}
          onChangeExternalWorks={setters.setExternalWorks}
        />
      ),
    },
    {
      id: "extras",
      icon: "☀️",
      label: "Extras (UFH / AC / Solar)",
      amount: estimate.extras.totalCost,
      content: (
        <ExtrasForm
          extras={extrasState}
          onChange={(nextExtras) => setters.setRoom({ ...room, extras: nextExtras })}
        />
      ),
    },
  ];
}
