# NeuraVapor lab

The live design uses the original lamp and workbench theme.

## Materials and type

Bricolage Grotesque sets the headings. Atkinson Hyperlegible Next carries body text and instrument readings. Daylight uses #F0EEE8 with #162A2C ink. At night #0C2026 sits behind #E3EEEE text. Rust marks heat, blue marks cooling and teal follows the water. Measurements include their units.

## Interaction

The pull cord and the header switch share a local preference. Keyboard users can activate the switch with Space or Enter. The seven chapter markers and scroll control the same camera. Smaller screens keep the stage above the text. Reduced motion shows a representative frame at each stop. The film opens in a native dialog and releases its player when closed.

The last chapter links directly to three simulator experiments. Field notes explain the assumptions behind the model. The About page contains the diagram, experimental plan and film description.

## Source

See web/src/style.css and web/src/styles/tokens.css for styling, web/src/story for content and web/src/stage for camera and water behaviour. The site build uses local assets. See THIRD_PARTY.md for licences.

## Typography and interface

![NeuraVapor light and dark wordmarks](docs/brand/NeuraVapor.png)

The copper and teal shapes share a curved boundary representing the membrane. The three experiment previews use twelve frames each, captured at 640 × 320 from the simulator. With reduced motion enabled they remain still.
