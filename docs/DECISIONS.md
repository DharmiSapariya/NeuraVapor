# Delivery scope

The simulator runs on localhost. This release includes Bench, Rig, Runs and Hall. The source baseline is recorded in AUDIT.md. Local tests and screenshots are included.

## Limits of the implementation

- The default drawing remains SVG for readability and fallback. The separate WebGL cutaway changes the depth of the section solids and keeps their exposed faces hatched. It uses schematic boxes, simplified tracers and an illustrative fan. Its geometry does not reproduce all probe fittings, curved surfaces or physics in the catalogue. The SVG droplets use deterministic illustrative sites and a simplified arrival model. They do not implement full three-dimensional merging. The SVG is the PNG export view.
- Hall and Rig share assembly geometry. Positions, exploded routes and the displayed footprint are illustrative. The net table is a design reference. Wiring endpoints, part dimensions and fitted protections await inspection. K13.gap_mm can supply a measured gap for the drawing. The remaining dimension register is not a complete parametric CAD input.
- Run replay uses recorded intervals. The temperature chart uses elapsed time. The duty strips use sample positions. CSV clients support the supplied legacy columns. They do not reconstruct information missing from the original log.
- No water yield, verified energy result, calibration, physical wiring test, Pi watchdog deployment, hardware commissioning, independent installation, physical phone benchmark or full accessibility certification is claimed. The exported commissioning record remains blank. The optional hardware modes are locked out. Physical testing and a reviewed hardware build are prerequisites to any bench operation.
- The hall model uses explicit assumptions because the referenced hall equations are missing. The assumptions and recovery input are explained in HALL_MODEL.md.
- The build does not claim every pixel, performance or walkthrough acceptance check in the master specification. Screenshots are from headless Chrome with software WebGL. The Finder launcher is supplied for convenience. The release extraction check used Python directly.
