// RIFT RAGE - Customizable 18mm Faction Emblem Disc
// Edit `emblem_text` below (or replace with an SVG import) to personalize each friend's Champion!
// Tip: Set a Filament Color Swap (M600) at Z = 2.0mm for crisp two-tone emblems.

$fn = 64;

emblem_text = "BABCIA"; // Change to "CATS", "JANUSZ", "BABCIA", "VHS", "TRASH", "PIGEON", or your friend's tag!
disc_d      = 18.0;
base_h      = 2.0;
relief_h    = 1.0;

union() {
    // Chamfered base coin
    cylinder(h = 0.4, d1 = disc_d - 0.6, d2 = disc_d);
    translate([0, 0, 0.4])
        cylinder(h = base_h - 0.4, d = disc_d);

    // Raised outer border ring (embedded 0.2mm)
    translate([0, 0, base_h - 0.2])
        difference() {
            cylinder(h = relief_h + 0.2, d = disc_d - 0.4);
            translate([0, 0, -0.1])
                cylinder(h = relief_h + 0.4, d = disc_d - 2.6);
        }

    // Raised Faction Tag (embedded 0.2mm)
    translate([0, 0, base_h - 0.2])
        linear_extrude(height = relief_h + 0.2)
            text(
                emblem_text,
                size = len(emblem_text) > 4 ? 3.2 : 4.2,
                font = "Liberation Sans:style=Bold",
                halign = "center",
                valign = "center"
            );
}
