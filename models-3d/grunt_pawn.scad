// RIFT RAGE - Universal 22mm Base Grunt Pawn (FDM Support-Free)
// Fits all standard 22mm snap-on Buff Rings and Curse Rings (up to 2 stacked!)

$fn = 64;

// --- Parametric Dimensions ---
base_d       = 22.0;  // Universal base diameter (DO NOT change if using standard rings)
base_h       = 8.0;   // Tall enough to stack 2x 3.6mm snap-on rings vertically
total_h      = 28.0;
bottom_chamf = 0.5;   // Prevents elephant-foot fit issues

module universal_base() {
    difference() {
        union() {
            // Bottom chamfered entry
            cylinder(h = bottom_chamf, d1 = base_d - 1.0, d2 = base_d);
            // Main cylindrical ring-mounting zone
            translate([0, 0, bottom_chamf])
                cylinder(h = base_h - bottom_chamf - 0.6, d = base_d);
            // Subtle tactile divider groove at mid-height (z = 4.0mm)
            translate([0, 0, base_h - 0.6])
                cylinder(h = 0.6, d1 = base_d, d2 = base_d - 1.2);
        }
        // Shallow mid-height ring-separator groove
        translate([0, 0, 3.8])
            rotate_extrude()
                translate([base_d/2, 0, 0])
                    polygon([[0.1, -0.35], [-0.35, 0], [0.1, 0.35]]);
    }
}

module grunt_body() {
    // Stylized faceted sci-fi/eldritch pawn torso (zero overhangs > 45 deg)
    translate([0, 0, base_h]) {
        // Lower armored skirt
        cylinder(h = 4.0, d1 = 17.5, d2 = 13.0, $fn = 8);
        // Core pillar
        translate([0, 0, 4.0])
            cylinder(h = 9.0, d1 = 13.0, d2 = 10.5, $fn = 8);
        // Flared shoulder collar (45 deg safe flare)
        translate([0, 0, 13.0])
            cylinder(h = 2.5, d1 = 10.5, d2 = 13.5, $fn = 8);
        // Faceted visor/helmet crown
        translate([0, 0, 15.5])
            cylinder(h = 4.5, d1 = 13.5, d2 = 5.0, $fn = 8);
    }
}

union() {
    universal_base();
    grunt_body();
}
