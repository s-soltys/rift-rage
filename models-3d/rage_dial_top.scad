// RIFT RAGE - Tactile Rage / Energy Dial (Part 2: Windowed Snap Cover)
// Snaps straight onto rage_dial_base.scad. Leaves knurled rim exposed for one-thumb spinning!

$fn = 72;

cover_d     = 43.0;
cover_h     = 2.4;
bore_d      = 8.4;   // +0.25mm radial clearance over 7.9mm shaft
win_r       = 15.2;  // Matches text_r on rage_dial_base.scad
win_w       = 9.6;
win_h       = 8.6;

difference() {
    union() {
        // Main cover disc with subtle top bevel
        cylinder(h = cover_h - 0.5, d = cover_d);
        translate([0, 0, cover_h - 0.5])
            cylinder(h = 0.5, d1 = cover_d, d2 = cover_d - 1.0);

        // Raised pointer triangle below the viewing window (embedded 0.2mm into cover)
        translate([0, 7.6, cover_h - 0.2])
            linear_extrude(height = 1.0)
                polygon([[0, 2.2], [-2.2, -0.8], [2.2, -0.8]]);

        // Raised "RAGE" title at 6 o'clock (embedded 0.2mm into cover)
        translate([0, -12.2, cover_h - 0.2])
            linear_extrude(height = 1.0)
                text(
                    "RAGE",
                    size = 5.0,
                    font = "Liberation Sans:style=Bold",
                    halign = "center",
                    valign = "center"
                );
    }

    // Center snap bore (with slight top chamfer to seat the snap lip neatly)
    translate([0, 0, -0.2])
        cylinder(h = cover_h + 0.4, d = bore_d);
    translate([0, 0, cover_h - 0.5])
        cylinder(h = 0.6, d1 = bore_d, d2 = bore_d + 0.8);

    // Rounded viewing window at 12 o'clock
    translate([0, win_r, -0.2])
        linear_extrude(height = cover_h + 0.6)
            offset(r = 1.8)
                square([win_w - 3.6, win_h - 3.6], center = true);
}
